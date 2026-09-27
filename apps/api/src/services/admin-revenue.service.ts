import prisma from "../lib/prisma.js";
import { feeCalculator } from "../helper/fee-calculator.js";
import { getAccountBalance } from "../lib/baas.js";
import type { AdminRevenueQueryInput } from "../validators/admin-query.validator.js";

const REVENUE_ACCOUNT_ID = process.env.ANCHOR_REVENUE_ACCOUNT_ID;

interface RevenueGroupRow {
  period: string;
  totalFees: number;
  txCount: number;
}

function truncateDate(date: Date, groupBy: "day" | "week" | "month"): Date {
  const d = new Date(date);
  if (groupBy === "day") {
    d.setHours(0, 0, 0, 0);
  } else if (groupBy === "week") {
    const dayOfWeek = d.getDay();
    d.setDate(d.getDate() - dayOfWeek);
    d.setHours(0, 0, 0, 0);
  } else {
    d.setDate(1);
    d.setHours(0, 0, 0, 0);
  }
  return d;
}

export const adminRevenueService = {
  async summary(query: AdminRevenueQueryInput) {
    const { groupBy, from, to } = query;

    // Default range: last 30 days
    const effectiveFrom =
      from ?? new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    const effectiveTo = to ?? new Date();

    // Get all settled fee transactions in the range
    const settledFees = await prisma.transaction.findMany({
      where: {
        feeSettledAt: { not: null },
        createdAt: {
          gte: effectiveFrom,
          lte: effectiveTo,
        },
      },
      select: {
        amount: true,
        createdAt: true,
      },
    });

    // Reconstruct fee per row via feeCalculator and group by period
    const grouped = new Map<string, RevenueGroupRow>();

    for (const tx of settledFees) {
      const fee = feeCalculator(Number(tx.amount)) ?? 0;
      const periodKey = truncateDate(tx.createdAt, groupBy).toISOString();
      const existing = grouped.get(periodKey);
      if (existing) {
        existing.totalFees += fee;
        existing.txCount += 1;
      } else {
        grouped.set(periodKey, {
          period: periodKey,
          totalFees: fee,
          txCount: 1,
        });
      }
    }

    const trend = Array.from(grouped.values()).sort((a, b) =>
      a.period.localeCompare(b.period),
    );

    const totalFees = trend.reduce((sum, row) => sum + row.totalFees, 0);
    const totalTxCount = trend.reduce((sum, row) => sum + row.txCount, 0);

    // Live Anchor balance for the REVENUE account
    let liveBalance: number | null = null;
    let liveBalanceError: string | null = null;

    if (REVENUE_ACCOUNT_ID) {
      try {
        const { availableBalance, ledgerBalance } =
          await getAccountBalance(REVENUE_ACCOUNT_ID);
        // availableBalance is in kobo → convert to naira
        liveBalance = availableBalance / 100;
      } catch (error) {
        liveBalanceError =
          (error as Error).message || "Failed to fetch REVENUE account balance";
      }
    } else {
      liveBalanceError =
        "ANCHOR_REVENUE_ACCOUNT_ID not configured — live balance unavailable";
    }

    const delta =
      liveBalance !== null ? liveBalance - totalFees / 100 : null;

    return {
      trend,
      summary: {
        totalFees,
        totalTxCount,
      },
      liveBalance,
      liveBalanceError,
      delta,
      reconciled: delta !== null && Math.abs(delta) < 0.01,
    };
  },
};
