// KYC Tier Limits Configuration
//
// Mapping (corrected from audit):
// kycTier 0 = Anchor Tier 0 (unverified, no limits needed - blocked by requireVerified)
// kycTier 1 = Anchor Tier 1 (BVN verified)
// kycTier 2 = Anchor Tier 2 (document verified)
// kycTier 3 = Not implemented

export interface TierLimits {
  dailyTransferLimit: number;  // NGN
  totalBalanceCap: number;     // NGN (sum of all 4 wallets)
}

export const TIER_LIMITS: Record<number, TierLimits> = {
  0: {
    dailyTransferLimit: 0,
    totalBalanceCap: 0,
  },
  1: {
    dailyTransferLimit: 50_000,
    totalBalanceCap: 200_000,
  },
  2: {
    dailyTransferLimit: 300_000,
    totalBalanceCap: 600_000,
  },
  3: {
    dailyTransferLimit: 700_000,
    totalBalanceCap: 2_000_000,
  },
};

export function getTierLimits(kycTier: number): TierLimits {
  return TIER_LIMITS[kycTier] ?? TIER_LIMITS[0]!;
}

export function getDailyTransferLimit(kycTier: number): number {
  return getTierLimits(kycTier).dailyTransferLimit;
}

export function getTotalBalanceCap(kycTier: number): number {
  return getTierLimits(kycTier).totalBalanceCap;
}

export interface DailyTransferCheckResult {
  allowed: boolean;
  currentDailyTotal: number;
  limit: number;
  remaining: number;
  projectedTotal: number;
}

export interface BalanceCapCheckResult {
  allowed: boolean;
  currentTotalBalance: number;
  incomingAmount: number;
  projectedTotal: number;
  cap: number;
  remaining: number;
}

/**
 * Get the start of today in WAT (UTC+1) as a UTC Date for database queries.
 * WAT = UTC+1, so midnight WAT = 23:00 UTC previous day.
 */
function getStartOfTodayWAT(): Date {
  const now = new Date();
  // Add 1 hour to convert UTC to WAT representation
  const watTime = new Date(now.getTime() + 60 * 60 * 1000);
  // Floor to start of day in WAT (sets UTC hours to 00:00:00)
  watTime.setUTCHours(0, 0, 0, 0);
  // Subtract 1 hour to convert back to UTC
  return new Date(watTime.getTime() - 60 * 60 * 1000);
}

/**
 * Check if a transfer would exceed the user's daily transfer limit.
 * Sums all successful outbound transfers (type: transfer, withdrawal)
 * from today (WAT midnight to now).
 */
export async function checkDailyTransferLimit(
  prisma: any,
  userId: string,
  kycTier: number,
  proposedAmount: number,
): Promise<DailyTransferCheckResult> {
  const limit = getDailyTransferLimit(kycTier);

  // Tier 0 has no limit (but is blocked by requireVerified anyway)
  if (limit === 0) {
    return { allowed: true, currentDailyTotal: 0, limit: 0, remaining: 0, projectedTotal: proposedAmount };
  }

  const startOfTodayUTC = getStartOfTodayWAT();

  const result = await prisma.transaction.aggregate({
    where: {
      userId,
      type: { in: ["transfer", "withdrawal"] },
      status: "success",
      createdAt: { gte: startOfTodayUTC },
    },
    _sum: { amount: true },
  });

  const currentDailyTotal = Math.abs(Number(result._sum.amount ?? 0));
  const projectedTotal = currentDailyTotal + proposedAmount;
  const remaining = Math.max(0, limit - currentDailyTotal);

  return {
    allowed: projectedTotal <= limit,
    currentDailyTotal,
    limit,
    remaining,
    projectedTotal,
  };
}

/**
 * Check if crediting an amount would exceed the user's total balance cap.
 * Sums balances across all 4 wallet types.
 */
export async function checkTotalBalanceCap(
  prisma: any,
  userId: string,
  kycTier: number,
  incomingAmount: number,
): Promise<BalanceCapCheckResult> {
  const cap = getTotalBalanceCap(kycTier);

  // Tier 0 has no cap (but is blocked by requireVerified anyway)
  if (cap === 0) {
    return {
      allowed: true,
      currentTotalBalance: 0,
      incomingAmount,
      projectedTotal: incomingAmount,
      cap: 0,
      remaining: 0
    };
  }

  const wallets = await prisma.wallet.findMany({
    where: { userId },
    select: { balance: true },
  });

  const currentTotalBalance = wallets.reduce(
    (sum: number, w: any) => sum + Number(w.balance),
    0
  );

  const projectedTotal = currentTotalBalance + incomingAmount;
  const remaining = Math.max(0, cap - currentTotalBalance);

  return {
    allowed: projectedTotal < cap,
    currentTotalBalance,
    incomingAmount,
    projectedTotal,
    cap,
    remaining,
  };
}