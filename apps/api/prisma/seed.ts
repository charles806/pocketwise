import prisma from "../src/lib/prisma";
import bcrypt from "bcrypt";

async function main() {
  console.log("Seeding test data...");

  const passwordHash = await bcrypt.hash("Test1234!", 12);
  const pinHash = await bcrypt.hash("1236", 12);

  // Tier 0 — just signed up, no KYC, can't transfer
  const tier0User = await prisma.user.upsert({
    where: { email: "tier0@test.pocketwise.xyz" },
    update: {},
    create: {
      email: "tier0@test.pocketwise.xyz",
      firstName: "Tari",
      lastName: "NotVerified",
      userName: "tari_tier0",
      phone: "+2348000000001",
      dateOfBirth: new Date("2000-01-01"),
      passwordHash,
      kycTier: 0,
      onboardingComplete: false,
    },
  });

  // Tier 1 — BVN verified, can transfer, has wallets/transactions/goals below
  const tier1User = await prisma.user.upsert({
    where: { email: "tier1@test.pocketwise.xyz" },
    update: {},
    create: {
      email: "tier1@test.pocketwise.xyz",
      firstName: "Emeka",
      lastName: "Verified",
      userName: "emeka_tier1",
      phone: "+2348000000002",
      dateOfBirth: new Date("1998-05-10"),
      passwordHash,
      transferPin: pinHash,
      kycTier: 1,
      baasAccountId: "test-baas-account-001",
      onboardingComplete: true,
    },
  });

  // Frozen account, for testing freeze enforcement
  const frozenUser = await prisma.user.upsert({
    where: { email: "frozen@test.pocketwise.xyz" },
    update: {},
    create: {
      email: "frozen@test.pocketwise.xyz",
      firstName: "Bola",
      lastName: "Frozen",
      userName: "bola_frozen",
      phone: "+2348000000003",
      dateOfBirth: new Date("1995-03-15"),
      passwordHash,
      transferPin: pinHash,
      kycTier: 1,
      baasAccountId: "test-baas-account-002",
      onboardingComplete: true,
      isFrozen: true,
    },
  });

  // Wallets, 50/30/10/10 split
  const walletUsers = [
    { user: tier1User, baseBalance: 100000 },
    { user: frozenUser, baseBalance: 50000 },
  ];

  for (const { user, baseBalance } of walletUsers) {
    for (const [type, share] of [["spend", 0.5], ["savings", 0.3], ["emergency", 0.1], ["flex", 0.1]] as const) {
      await prisma.wallet.upsert({
        where: { userId_type: { userId: user.id, type } },
        update: {},
        create: { userId: user.id, type, balance: baseBalance * share },
      });
    }
  }

  const spendWallet = await prisma.wallet.findFirst({
    where: { userId: tier1User.id, type: "spend" },
  });

  if (spendWallet) {
    await prisma.transaction.createMany({
      data: [
        { userId: tier1User.id, walletId: spendWallet.id, type: "transfer", amount: -5000, status: "success", reference: "test-ref-001", reasonId: "food" },
        { userId: tier1User.id, walletId: spendWallet.id, type: "transfer", amount: -2000, status: "pending", reference: "test-ref-002", reasonId: "transport" },
        { userId: tier1User.id, walletId: spendWallet.id, type: "transfer", amount: -10000, status: "failed", reference: "test-ref-003", reasonId: "rent" },
      ],
      skipDuplicates: true,
    });
  }

  // Savings goals: active, near-threshold active, and completed
  if ((await prisma.savingsGoal.count({ where: { userId: tier1User.id } })) === 0) {
    await prisma.savingsGoal.createMany({
      data: [
        { userId: tier1User.id, title: "New Laptop", targetAmount: 500000, currentAmount: 150000, deadline: new Date("2027-06-01"), status: "ACTIVE", isCompleted: false },
        { userId: tier1User.id, title: "Emergency Fund", targetAmount: 200000, currentAmount: 190000, deadline: new Date("2027-01-01"), status: "ACTIVE", isCompleted: false },
        { userId: tier1User.id, title: "Japa Fund", targetAmount: 1000000, currentAmount: 1000000, deadline: new Date("2026-12-01"), status: "COMPLETED", isCompleted: true, completedAt: new Date() },
      ],
    });
  }

  await prisma.waitlist.createMany({
    data: [
      { email: "waitlist1@test.pocketwise.xyz", isEligibleForBonus: true },
      { email: "waitlist2@test.pocketwise.xyz", isEligibleForBonus: true },
      { email: "waitlist3@test.pocketwise.xyz", isEligibleForBonus: false },
    ],
    skipDuplicates: true,
  });

  console.log("Seed complete. Test passwords: Test1234! / PIN: 1236");
  console.log(`- ${tier0User.email} (tier 0, no PIN set)`);
  console.log(`- ${tier1User.email} (tier 1, has wallets/transactions/goals)`);
  console.log(`- ${frozenUser.email} (tier 1, frozen)`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });