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

    // Totals for the whole filtered set, not just the current page.
    //
    // A single `groupBy` over status gives us the per-status counts and the
    // amount sum in one round trip. The previous version loaded every matching
    // row into memory to reduce it in JS, which grows without bound and would
    // fall over on a real dataset.
    const byStatus = await prisma.transaction.groupBy({
      by: ["status"],
      where: where as any,
      _count: { _all: true },
      _sum: { amount: true },
    });

    const countFor = (status: string): number =>
      byStatus.find((row) => row.status === status)?._count._all ?? 0;

    const totalAmount = byStatus.reduce(
      (sum, row) => sum + Number(row._sum.amount ?? 0),
      0,
    );

    const summary = {
      totalAmount,
      successCount: countFor("success"),
      failedCount: countFor("failed"),
      pendingCount: countFor("pending"),
    };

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
      summary,
    };
  },
};
