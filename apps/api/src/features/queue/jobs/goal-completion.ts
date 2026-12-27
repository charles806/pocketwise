import type { Request, Response } from "express";
import prisma from "../../../lib/prisma.js";
import { savingsGoalService } from "../../../services/saving-goal.service.js";
import { sendError, sendSuccess } from "../../../utils/response.js";
import {
  failureCallbackUrl,
  handleDispatchError,
  jobBaseUrl,
  publishBatch,
} from "../../queue/queue-utils.js";
import { logger } from "../../../utils/logger.js";

const RUN_PATH = "/api/internal/jobs/goal-completion/run";

const SKIPPABLE_ERRORS = ["Goal not found"];

export async function dispatchGoalCompletion(
  _req: Request,
  res: Response,
): Promise<void> {
  try {
    const expiredGoals = await prisma.savingsGoal.findMany({
      where: {
        isCompleted: false,
        status: "ACTIVE",
        deletedAt: null,
        completionAttemptedAt: null,
        deadline: { lte: new Date() },
      },
      select: { id: true, userId: true },
    });

    await publishBatch(
      expiredGoals.map((goal: { id: any; userId: any; }) => ({
        url: `${jobBaseUrl()}${RUN_PATH}`,
        body: { goalId: goal.id, userId: goal.userId },
        deduplicationId: `goal-completion-${goal.id}`,
        retries: 3,
        callback: failureCallbackUrl(),
      })),
    );

    sendSuccess(res, "Goal completion jobs dispatched", {
      dispatched: expiredGoals.length,
    });
  } catch (error) {
    logger.error("Goal completion dispatch failed", error, {
      jobName: "goal-completion",
      operation: "dispatch",
    });
    handleDispatchError(res, error, "Failed to dispatch goal completion jobs");
  }
}

export async function runGoalCompletion(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const body = Buffer.isBuffer(req.body) ? JSON.parse(req.body.toString()) : req.body;
    const { goalId, userId } = body as {
      goalId?: string;
      userId?: string;
    };
    if (!goalId || !userId) {
      sendError(res, "goalId and userId are required", 400);
      return;
    }

    await savingsGoalService.completeGoal(goalId, userId, {
      automatic: true,
    });
    sendSuccess(res, "Goal completed", { goalId }, 200);
  } catch (error) {
    logger.error("Goal completion job failed", error, {
      jobName: "goal-completion",
      operation: "run",
    });
    const message = (error as Error).message ?? "";
    if (SKIPPABLE_ERRORS.some((prefix) => message.includes(prefix))) {
      sendSuccess(res, "Goal no longer eligible, skipped", {}, 200);
      return;
    }
    sendError(res, "Failed to complete goal", 500, error);
  }
}
