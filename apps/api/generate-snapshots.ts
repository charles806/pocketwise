import "dotenv/config";
import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

// Replicate the analytics service logic
const getDayBounds = (date: Date) => {
  const LAGOS_OFFSET_MS = 60 * 60 * 1000;
  const shifted = new Date(date.getTime() + LAGOS_OFFSET_MS);
  shifted.setUTCHours(0, 0, 0, 0);
  const start = new Date(shifted.getTime() - LAGOS_OFFSET_MS);
  const end = new Date(start.getTime() + 24 * 60 * 60 * 1000);
  return { start, end };
};

const adapter = new PrismaPg(
  { connectionString: process.env.DATABASE_URL },
  {
    onPoolError: (error) => console.error("[PostgreSQL Pool Error]:", error),
    onConnectionError: (error) => console.error("[PostgreSQL Connection Error]:", error),
  },
);

const prisma = new PrismaClient({ adapter });

async function userMetric(date: Date = new Date()) {
  const { start, end } = getDayBounds(date);

  const [
    newSignups,
    totalUsers,
    completeOnboarding,
    incompleteOnboarding,
    tier0,
    tier1,
    tier2,
    tier3,
  ] = await Promise.all([
    prisma.user.count({
      where: {
        isSimulationMode: false,
        createdAt: { gte: start, lt: end },
      },
    }),
    prisma.user.count({
      where: {
        isSimulationMode: false,
        createdAt: { lt: end },
      },
    }),
    prisma.user.count({
      where: {
        isSimulationMode: false,
        onboardingComplete: true,
        createdAt: { lt: end },
      },
    }),
    prisma.user.count({
      where: {
        isSimulationMode: false,
        onboardingComplete: false,
        createdAt: { lt: end },
      },
    }),
    prisma.user.count({
      where: {
        isSimulationMode: false,
        kycTier: 0,
        createdAt: { lt: end },
      },
    }),
    prisma.user.count({
      where: {
        isSimulationMode: false,
        kycTier: 1,
        createdAt: { lt: end },
      },
    }),
    prisma.user.count({
      where: {
        isSimulationMode: false,
        kycTier: 2,
        createdAt: { lt: end },
      },
    }),
    prisma.user.count({
      where: {
        isSimulationMode: false,
        kycTier: 3,
        createdAt: { lt: end },
      },
    }),
  ]);

  return {
    newSignups,
    totalUsers,
    onboarding: { complete: completeOnboarding, incomplete: incompleteOnboarding },
    kycDistribution: { tier0, tier1, tier2, tier3 },
    enhancedKycUsers: tier3,
  };
}

async function transactionMetric(date: Date = new Date()) {
  const { start, end } = getDayBounds(date);

  const [successfulTransactionCount, successfulTransferVolume] = await Promise.all([
    prisma.transaction.count({
      where: {
        status: "success",
        user: { isSimulationMode: false },
        createdAt: { gte: start, lt: end },
      },
    }),
    prisma.transaction.aggregate({
      where: {
        status: "success",
        user: { isSimulationMode: false },
        createdAt: { gte: start, lt: end },
      },
      _sum: { amount: true },
    }),
  ]);
  const successfulVolume = successfulTransferVolume._sum.amount ?? 0;
  return { successfulTransactionCount, successfulVolume };
}

async function savingGoalMetric() {
  const [activeGoals, pausedGoals, completeGoals] = await Promise.all([
    prisma.savingsGoal.count({
      where: { status: "ACTIVE", isCompleted: false, deletedAt: null, user: { isSimulationMode: false } },
    }),
    prisma.savingsGoal.count({
      where: { status: "PAUSED", deletedAt: null, user: { isSimulationMode: false } },
    }),
    prisma.savingsGoal.count({
      where: { isCompleted: true, deletedAt: null, user: { isSimulationMode: false } },
    }),
  ]);
  return { activeGoals, pausedGoals, completeGoals };
}

async function walletMetric() {
  const [spend, savings, emergency, flex] = await Promise.all([
    prisma.wallet.aggregate({ where: { type: "spend", user: { isSimulationMode: false } }, _sum: { balance: true } }),
    prisma.wallet.aggregate({ where: { type: "savings", user: { isSimulationMode: false } }, _sum: { balance: true } }),
    prisma.wallet.aggregate({ where: { type: "emergency", user: { isSimulationMode: false } }, _sum: { balance: true } }),
    prisma.wallet.aggregate({ where: { type: "flex", user: { isSimulationMode: false } }, _sum: { balance: true } }),
  ]);
  return {
    totalSpendWalletBalance: spend._sum.balance ?? 0,
    totalSavingsWalletBalance: savings._sum.balance ?? 0,
    totalEmergencyWalletBalance: emergency._sum.balance ?? 0,
    totalFlexWalletBalance: flex._sum.balance ?? 0,
  };
}

async function waitlistMetric(date: Date = new Date()) {
  const { start, end } = getDayBounds(date);

  const [waitlistSize, newWaitlistSignups, waitlistEmails] = await Promise.all([
    prisma.waitlist.count({ where: { createdAt: { lt: end } } }),
    prisma.waitlist.count({ where: { createdAt: { gte: start, lt: end } } }),
    prisma.waitlist.findMany({ where: { createdAt: { lt: end } }, select: { email: true } }),
  ]);

  const emails = waitlistEmails.map((w) => w.email);
  const converted = emails.length
    ? await prisma.user.count({
        where: { email: { in: emails }, isSimulationMode: false, createdAt: { lt: end } },
      })
    : 0;

  return {
    waitlistSize,
    newWaitlistSignups,
    converted,
    conversionRate: waitlistSize > 0 ? converted / waitlistSize : 0,
  };
}

async function kycMetric(date: Date = new Date()) {
  const { end } = getDayBounds(date);

  const [totalUsers, completedUsers] = await Promise.all([
    prisma.user.count({ where: { isSimulationMode: false, createdAt: { lt: end } } }),
    prisma.user.count({ where: { isSimulationMode: false, kycTier: { gte: 2 }, createdAt: { lt: end } } }),
  ]);

  return {
    totalUsers,
    completedUsers,
    completionRate: totalUsers > 0 ? completedUsers / totalUsers : 0,
  };
}

async function transactionVolumeByType(date: Date = new Date()) {
  const { start, end } = getDayBounds(date);

  const [deposit, transfer, p2p, other] = await Promise.all([
    prisma.transaction.aggregate({
      where: { type: "deposit", status: "success", user: { isSimulationMode: false }, createdAt: { gte: start, lt: end } },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.transaction.aggregate({
      where: { type: "transfer", status: "success", user: { isSimulationMode: false }, createdAt: { gte: start, lt: end } },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.transaction.aggregate({
      where: { type: "internal_transfer", status: "success", user: { isSimulationMode: false }, createdAt: { gte: start, lt: end } },
      _sum: { amount: true },
      _count: true,
    }),
    prisma.transaction.aggregate({
      where: {
        type: { notIn: ["deposit", "transfer", "internal_transfer"] },
        status: "success",
        user: { isSimulationMode: false },
        createdAt: { gte: start, lt: end },
      },
      _sum: { amount: true },
      _count: true,
    }),
  ]);

  return {
    deposit: { volume: deposit._sum.amount ?? 0, count: deposit._count },
    transfer: { volume: transfer._sum.amount ?? 0, count: transfer._count },
    p2p: { volume: p2p._sum.amount ?? 0, count: p2p._count },
    other: { volume: other._sum.amount ?? 0, count: other._count },
  };
}

async function generateDailySnapshot(date: Date = new Date()) {
  const { start } = getDayBounds(date);

  const existingSnapshot = await prisma.dailyMetricsSnapshot.findUnique({
    where: { date: start },
  });

  if (existingSnapshot) {
    return { success: true, created: false, message: "Snapshot already exists for this date", snapshot: existingSnapshot };
  }

  const [
    userMetrics,
    transactionMetrics,
    savingGoalMetrics,
    walletMetrics,
    waitlistMetrics,
    kycMetrics,
    transactionVolumeByTypeMetrics,
  ] = await Promise.all([
    userMetric(date),
    transactionMetric(date),
    savingGoalMetric(),
    walletMetric(),
    waitlistMetric(date),
    kycMetric(date),
    transactionVolumeByType(date),
  ]);

  try {
    const snapshot = await prisma.dailyMetricsSnapshot.create({
      data: {
        date: start,
        newSignups: userMetrics.newSignups,
        totalUsers: userMetrics.totalUsers,
        onboardingCompleteUsers: userMetrics.onboarding.complete,
        onboardingIncompleteUsers: userMetrics.onboarding.incomplete,
        kycTier0Users: userMetrics.kycDistribution.tier0,
        kycTier1Users: userMetrics.kycDistribution.tier1,
        kycTier2Users: userMetrics.kycDistribution.tier2,
        kycTier3Users: userMetrics.kycDistribution.tier3,
        kycCompletedUsers: kycMetrics.completedUsers,
        enhancedKycUsers: userMetrics.enhancedKycUsers,
        successfulTransactionCount: transactionMetrics.successfulTransactionCount,
        successfulTransactionVolume: transactionMetrics.successfulVolume,
        waitlistSize: waitlistMetrics.waitlistSize,
        newWaitlistSignups: waitlistMetrics.newWaitlistSignups,
        conversionRate: waitlistMetrics.conversionRate,
        depositVolume: transactionVolumeByTypeMetrics.deposit.volume,
        depositCount: transactionVolumeByTypeMetrics.deposit.count,
        transferVolume: transactionVolumeByTypeMetrics.transfer.volume,
        transferCount: transactionVolumeByTypeMetrics.transfer.count,
        p2pVolume: transactionVolumeByTypeMetrics.p2p.volume,
        p2pCount: transactionVolumeByTypeMetrics.p2p.count,
        otherVolume: transactionVolumeByTypeMetrics.other.volume,
        otherCount: transactionVolumeByTypeMetrics.other.count,
        activeGoals: savingGoalMetrics.activeGoals,
        pausedGoals: savingGoalMetrics.pausedGoals,
        completedGoals: savingGoalMetrics.completeGoals,
        totalSpendBalance: walletMetrics.totalSpendWalletBalance,
        totalSavingsBalance: walletMetrics.totalSavingsWalletBalance,
        totalEmergencyBalance: walletMetrics.totalEmergencyWalletBalance,
        totalFlexBalance: walletMetrics.totalFlexWalletBalance,
      },
    });
    return { success: true, created: true, message: "Daily snapshot generated successfully", snapshot };
  } catch (error: any) {
    if (error?.code === "P2002") {
      const existingSnapshot = await prisma.dailyMetricsSnapshot.findUnique({ where: { date: start } });
      return { success: true, created: false, message: "Snapshot already exists for this date", snapshot: existingSnapshot };
    }
    throw error;
  }
}

async function main() {
  console.log("Generating 30 days of daily metrics snapshots for production database...");

  const today = new Date();
  const results = [];

  for (let i = 29; i >= 0; i--) {
    const date = new Date(today);
    date.setDate(date.getDate() - i);

    const result = await generateDailySnapshot(date);
    results.push({ date: date.toISOString().split('T')[0], ...result });

    console.log(`${date.toISOString().split('T')[0]}: ${result.message} ${result.created ? '✓' : ''}`);
  }

  const created = results.filter(r => r.created).length;
  const existing = results.filter(r => !r.created).length;
  console.log(`\nDone! Created: ${created}, Already existed: ${existing}`);

  await prisma.$disconnect();
}

main().catch(console.error);