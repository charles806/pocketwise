import { notificationService } from "../features/notifications/notification.service.js";
import { Prisma } from "@prisma/client";
import prisma from "../lib/prisma.js";
import {
  calculateDaysRemaining,
  calculateProgress,
} from "../utils/goal.utils.js";
import type {
  CreateSavingsGoalInput,
  UpdateSavingsGoalInput,
} from "../validators/savings-goal.validator.js";
import { transferWalletsInTransaction } from "./wallet.service.js";
import { cache, CACHE_KEYS, TTL } from "../lib/cache.js";
import { publishGoalCompletionNotification } from "../features/queue/jobs/goal-completion-notify.js";
import { logger } from "../utils/logger.js";


export const savingsGoalService = {
  async createSavingsGoal(userId: string, data: CreateSavingsGoalInput) {
    const checkGoal = await prisma.savingsGoal.findFirst({
      where: {
        userId: userId,
        isCompleted: false,
        deletedAt: null,
        status: "ACTIVE",
      },
    });

    if (checkGoal) {
      throw new Error("You already have an active savings goal");
    }

    const createGoal = await prisma.savingsGoal.create({
      data: {
        userId: userId,
        title: data.title,
        targetAmount: data.targetAmount,
        deadline: data.deadline,
        isCompleted: false,
        autoContribute: data.autoContribute,
        weeklyAmount:
          data.autoContribute && data.weeklyAmount
            ? new Prisma.Decimal(data.weeklyAmount)
            : null,
      },
    });

    await cache.del(CACHE_KEYS.savingsGoals(userId));
    notificationService.notifyGoalCreated(
      userId,
      data.title,
      Number(createGoal.targetAmount),
    );

    return {
      message: "Savings goal created successfully",
      result: createGoal,
    };
  },

  async getSavingsGoals(userId: string) {
    const cacheKey = CACHE_KEYS.savingsGoals(userId);
    const cached = await cache.get<object>(cacheKey);
    if (cached) return cached;

    const result = await prisma.savingsGoal.findMany({
      where: {
        userId: userId,
        deletedAt: null,
      },
      orderBy: {
        createdAt: "desc",
      },
    });

    const enrichedGoals = result.map((goal) => {
      const daysRemaining = goal.deadline
        ? calculateDaysRemaining(goal.deadline)
        : null;

      const progress = calculateProgress(
        Number(goal.currentAmount),
        Number(goal.targetAmount),
      );

      return { ...goal, daysRemaining, progress };
    });

    await cache.set(cacheKey, enrichedGoals, TTL.SAVINGS_GOALS);
    return enrichedGoals;
  },

  async updateSavingsGoal(
    userId: string,
    goalId: string,
    data: UpdateSavingsGoalInput,
  ) {
    const checkGoal = await prisma.savingsGoal.findFirst({
      where: {
        id: goalId,
        userId: userId,
        isCompleted: false,
        status: {
          in: ["ACTIVE", "PAUSED"],
        },
        deletedAt: null,
      },
    });

    if (!checkGoal) {
      throw Error("Savings goal not found or cannot be updated");
    }

    const update = await prisma.savingsGoal.update({
      where: {
        id: goalId,
      },
      data: Object.fromEntries(
        Object.entries(data).filter(([_, value]) => value !== undefined),
      ),
    });

    notificationService.notifyGoalUpdated(userId, update.title);

    await cache.del(CACHE_KEYS.savingsGoals(userId));
    return update;
  },

  async deleteSavingsGoal(userId: string, goalId: string) {
    const checkGoal = await prisma.savingsGoal.findFirst({
      where: {
        id: goalId,
        userId: userId,
        deletedAt: null,
        isCompleted: false,
      },
    });

    if (!checkGoal) {
      throw new Error("Savings goal not found or already deleted");
    }

    const softDelete = await prisma.savingsGoal.update({
      where: {
        id: goalId,
      },
      data: {
        deletedAt: new Date(),
      },
    });

    notificationService.notifyGoalDeleted(userId, checkGoal.title);

    await cache.del(CACHE_KEYS.savingsGoals(userId));
    return softDelete;
  },

  async completeGoal(
    goalId: string,
    userId: string,
    options?: { automatic?: boolean },
  ) {
    const result = await prisma.$transaction(async (tx) => {
      // Prevent concurrent completion attempts.
      await tx.$queryRaw`
      SELECT id FROM savings_goals
      WHERE id = ${goalId}::uuid
        AND user_id = ${userId}::uuid
      FOR UPDATE
    `;

      const goal = await tx.savingsGoal.findFirst({
        where: {
          id: goalId,
          userId,
          isCompleted: false,
          status: "ACTIVE",
          deletedAt: null,
        },
      });

      if (!goal) throw new Error("Goal not found");

      const amount = goal.currentAmount.toNumber();
      const progress =
        (amount / goal.targetAmount.toNumber()) * 100;

      if (progress < 80) {
        if (options?.automatic) {
          const updated = await tx.savingsGoal.update({
            where: { id: goalId },
            data: { completionAttemptedAt: new Date() },
          });

          return { goal: updated, completed: false, amount };
        }

        throw Object.assign(
          new Error(
            `You need at least 80% of your goal saved to complete it. You're at ${Math.floor(progress)}%.`,
          ),
          { statusCode: 400 },
        );
      }

      if (amount > 0) {
        await transferWalletsInTransaction(tx, {
          userId,
          fromType: "savings",
          toType: "spend",
          amount,
          type: "goal_completion",
          skipAllocationGuard: true,
        });
      }

      const completed = await tx.savingsGoal.update({
        where: { id: goalId },
        data: {
          isCompleted: true,
          status: "COMPLETED",
          completedAt: new Date(),
        },
      });

      return { goal: completed, completed: true, amount };
    });

    await cache.del(CACHE_KEYS.savingsGoals(userId));

    if (result.completed) {
      try {
        await publishGoalCompletionNotification({
          goalId,
          userId,
          goalTitle: result.goal.title,
          amount: result.amount,
        });
      } catch (error) {
        // The goal is already completed; a failed enqueue must not fail the
        // request. The notification is logged for follow-up instead.
        logger.error("Goal completion notification enqueue failed", error, {
          jobName: "goal-completion",
          operation: "publish_notification",
        });
      }
    }

    return result.goal;
  },

  async contributeToGoal(
    userId: string,
    goalId: string,
    amount: number,
    weekStart?: Date | string,
  ) {
    const weekStartDate =
      weekStart instanceof Date
        ? weekStart
        : new Date(`${weekStart}T00:00:00.000Z`);
    const findGoal = await prisma.savingsGoal.findFirst({
      where: {
        id: goalId,
        userId: userId,
        status: "ACTIVE",
        deletedAt: null,
      },
    });

    if (!findGoal) {
      const error = new Error("No Goal found") as any;
      error.statusCode = 404;
      throw error;
    }

    if (amount <= 0) {
      const error = new Error("Low Amount") as any;
      error.statusCode = 400;
      throw error;
    }

    const result = await prisma.$transaction(
      async (tx) => {
        if (weekStart) {
          const alreadyContributed = await tx.autoContribution.findUnique({
            where: {
              goalId_weekStart: { goalId, weekStart: weekStartDate },
            },
          });
          if (alreadyContributed) return null;
        }

        await tx.$queryRaw`
        SELECT id FROM wallets WHERE user_id = ${userId}::uuid AND type = 'savings' FOR UPDATE
      `;

        const wallet = await tx.wallet.findUnique({
          where: { userId_type: { userId, type: "savings" } },
        });

        if (!wallet) {
          const error = new Error("Savings wallet not found") as any;
          error.statusCode = 404;
          throw error;
        }

        const goals = await tx.savingsGoal.findMany({
          where: { userId, status: "ACTIVE", deletedAt: null },
          select: { currentAmount: true },
        });

        const totalAllocated = goals.reduce(
          (sum, g) => sum + g.currentAmount.toNumber(),
          0,
        );
        const unallocated = wallet.balance.toNumber() - totalAllocated;

        if (amount > unallocated) {
          const error = new Error("Insufficient unallocated savings.") as any;
          error.statusCode = 400;
          throw error;
        }

        const previousProgress = calculateProgress(
          findGoal.currentAmount.toNumber(),
          findGoal.targetAmount.toNumber(),
        );

        const update = await tx.savingsGoal.update({
          where: { id: goalId },
          data: { currentAmount: { increment: amount } },
        });

        const newProgress = calculateProgress(
          update.currentAmount.toNumber(),
          update.targetAmount.toNumber(),
        );

        if (weekStart) {
          await tx.autoContribution.create({
            data: {
              goalId,
              weekStart: weekStartDate,
              amount,
            },
          });
        }

        return { update, previousProgress, newProgress };
      },
    );

    if (!result) {
      return { skipped: true } as any;
    }

    const { update, previousProgress, newProgress } = result;

    const milestones = [25, 50, 75] as const;

    for (const milestone of milestones) {
      if (previousProgress < milestone && newProgress >= milestone) {
        notificationService.notifyGoalProgress(
          userId,
          findGoal.title,
          milestone,
        );
      }
    }

    await cache.del(CACHE_KEYS.savingsGoals(userId));

    return update;
  },
};
