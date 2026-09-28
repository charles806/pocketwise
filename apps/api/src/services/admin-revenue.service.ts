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

/**
 * Fees are only counted once they have settled, so `settledFees` is a lower
 * bound on what the platform has earned. The live REVENUE account balance, by
 * contrast, is a *total* of everything held in that account — settled fees
 * plus anything not yet allocated. The two are therefore not expected to be
 * equal; the gap between them is what we report.
 */
const UNEXPLAINED_TOLERANCE_NAIRA = 0.01;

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

    // `totalFees` is in kobo (smallest unit); the UI converts to naira.
    const totalFees = trend.reduce((sum, row) => sum + row.totalFees, 0);
    const totalTxCount = trend.reduce((sum, row) => sum + row.txCount, 0);

    // Live Anchor balance for the REVENUE account
    let liveBalance: number | null = null;
    let liveBalanceError: string | null = null;

    if (REVENUE_ACCOUNT_ID) {
      try {
        const { availableBalance } =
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

    // Both sides are naira. A positive gap means the account holds more than
    // the fees we have booked; a negative one means it holds less.
    const unexplained =
      liveBalance !== null ? liveBalance - totalFees / 100 : null;

    return {
      trend,
      summary: {
        totalFees,
        totalTxCount,
      },
      liveBalance,
      liveBalanceError,
      // Named for what it actually is: the unexplained remainder, not a
      // "delta" that invites the reader to assume the two sides must match.
      unexplained,
      reconciled: unexplained !== null && Math.abs(unexplained) < UNEXPLAINED_TOLERANCE_NAIRA,
    };
  },
};
