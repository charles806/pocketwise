import prisma from "../lib/prisma.js";
import type { AdminTransactionsQueryInput } from "../validators/admin-query.validator.js";

export const adminTransactionsService = {
  async list(query: AdminTransactionsQueryInput) {
    const {
      page,
      limit,
      userId,
      q,
      type,
      status,
      minAmount,
      maxAmount,
      from,
      to,
    } = query;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (userId) {
      where.userId = userId;
    }

    if (q) {
      // Search by user email, username, or transaction reference
      where.OR = [
        { user: { email: { contains: q, mode: "insensitive" } } },
        { user: { userName: { contains: q, mode: "insensitive" } } },
        { reference: { contains: q, mode: "insensitive" } },
      ];
    }

    if (type) {
      where.type = type;
    }

    if (status) {
      where.status = status;
    }

    if (minAmount !== undefined || maxAmount !== undefined) {
      where.amount = {
        ...(minAmount !== undefined ? { gte: minAmount } : {}),
        ...(maxAmount !== undefined ? { lte: maxAmount } : {}),
      };
    }

    if (from || to) {
      where.createdAt = {
        ...(from ? { gte: from } : {}),
        ...(to ? { lte: to } : {}),
      };
    }

    const [transactions, totalCount] = await Promise.all([
      prisma.transaction.findMany({
        where: where as any,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip,
        select: {
          id: true,
          type: true,
          amount: true,
          status: true,
          reason: true,
          reference: true,
          createdAt: true,
          user: { select: { id: true, email: true, userName: true } },
        },
      }),
      prisma.transaction.count({ where: where as any }),
    ]);

    // Compute totals for the filtered set
    const allMatchingIds = await prisma.transaction.findMany({
      where: where as any,
      select: { id: true, type: true, status: true, amount: true },
    });

    const totalAmount = allMatchingIds.reduce(
      (sum, t) => sum + Number(t.amount),
      0,
    );
    const successCount = allMatchingIds.filter(
      (t) => t.status === "success",
    ).length;
    const failedCount = allMatchingIds.filter(
      (t) => t.status === "failed",
    ).length;
    const pendingCount = allMatchingIds.filter(
      (t) => t.status === "pending",
    ).length;

    return {
      transactions: transactions.map((t) => ({
        ...t,
        amount: Number(t.amount),
      })),
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
      summary: {
        totalAmount,
        successCount,
        failedCount,
        pendingCount,
      },
    };
  },
};
