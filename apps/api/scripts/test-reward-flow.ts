import "dotenv/config";
import bcrypt from "bcrypt";
import prisma from "../src/lib/prisma.js";
import { webhookService } from "../src/services/webhook.service.js";
import {
  runRewardReconciliation,
} from "../src/features/queue/jobs/reward-reconciliation.js";
import { baasRequest, getAccountNumber } from "../src/lib/baas.js";
import { generateMockAccountNumber } from "../src/utils/account.js";

// ─────────────────────────────────────────────────────────────────────────────
// Sandbox E2E for the waitlist signup bonus (first-100 cohort).
//
// Phases:
//  1. Preconditions  — ANCHOR_REWARDS_SOURCE_ACCOUNT_ID is set and the MASTER
//     account is funded with ≥₦1,000 (rewards are funded from it).
//  2. Setup          — flags TEST_WAITLIST_EMAIL as eligible, creates a test
//                      user wired to TEST_BAAS_ACCOUNT_ID (a real sandbox
//                      DepositAccount), prints the account's virtual NUBAN.
//  3. Real deposit   — MANUAL step: use the Anchor dashboard → Deposit Accounts
//                      → "Simulate Transfer" into the printed NUBAN. The
//                      nip.inbound.completed webhook then claims + creates the
//                      reward. This script waits for the pending promo_credit
//                      row, polls Anchor until COMPLETED, runs the REAL
//                      reward-reconciliation runner, and asserts:
//                        • ₦1,000 lands ONLY in Spend
//                        • waitlistBonusCreditedAt is set
//                        • the promo_credit row is success
//  4. --logic-check  — in-process (no Anchor dependency): simulates a SECOND
//     deposit for the eligible user (must NOT re-award) and a FIRST deposit for
//     a NON-eligible user (must NOT award).
//
// ENV:
//   TEST_WAITLIST_EMAIL   Test address (required)
//   TEST_BAAS_ACCOUNT_ID  Real sandbox DepositAccount id for the test user
//   TEST_USERNAME         default "bonus_test_user"
//   TEST_PHONE            optional unique phone
//   TEST_PASSWORD         default "Test1234!"
//   WAIT_TIMEOUT_MS       how long to wait for the webhook+reward (default 180s)
//
// Run: npx tsx scripts/test-reward-flow.ts [--logic-check]
// ─────────────────────────────────────────────────────────────────────────────

const testEmail = (process.env.TEST_WAITLIST_EMAIL ?? "").trim().toLowerCase();
const testBaasAccountId = (process.env.TEST_BAAS_ACCOUNT_ID ?? "").trim();

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const resStub = {
  status: () => ({ json: () => undefined }),
  json: () => undefined,
};

const buildInboundWebhook = (
  accountId: string,
  amountKobo: number,
  reference: string,
) => ({
  type: "nip.inbound.completed",
  data: { relationships: { account: { data: { id: accountId } } } },
  included: [
    {
      type: "InboundNIPTransfer",
      attributes: { amount: amountKobo, reference },
    },
  ],
});

function requireEnv(name: string): void {
  if (!process.env[name]) {
    console.error(`[reward-flow] ✗ ${name} is not set — required.`);
    process.exit(1);
  }
}

async function setupEligibleUser(
  email: string,
  userName: string,
  baasAccountId: string,
): Promise<string> {
  const passwordHash = await bcrypt.hash(
    process.env.TEST_PASSWORD ?? "Test1234!",
    12,
  );
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    if (existing.baasAccountId) {
      console.log(`[reward-flow] Reusing existing user ${existing.id}.`);
      return existing.id;
    }
    await prisma.user.update({
      where: { id: existing.id },
      data: { baasAccountId },
    });
    return existing.id;
  }

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        firstName: "Bonus",
        lastName: "Test",
        email,
        userName,
        phone: process.env.TEST_PHONE || null,
        passwordHash,
        dateOfBirth: new Date("2000-01-01"),
        accountNumber: generateMockAccountNumber(),
        baasAccountId,
        onboardingComplete: true,
      },
    });
    await tx.wallet.createMany({
      data: [
        { userId: created.id, type: "spend" },
        { userId: created.id, type: "savings" },
        { userId: created.id, type: "emergency" },
        { userId: created.id, type: "flex" },
      ],
    });
    return created;
  });
  console.log(`[reward-flow] Created test user ${user.id}.`);
  return user.id;
}

async function checkPreconditions(): Promise<void> {
  requireEnv("ANCHOR_REWARDS_SOURCE_ACCOUNT_ID");
  const sourceId = process.env.ANCHOR_REWARDS_SOURCE_ACCOUNT_ID!;
  console.log(
    `[reward-flow] ANCHOR_REWARDS_SOURCE_ACCOUNT_ID=${sourceId} (MASTER account).`,
  );

  // Confirm the source account exists and holds ≥₦1,000. Balance comes back in
  // kobo (Anchor's lowest currency unit), so thresholds are also in kobo.
  try {
    const balance = await baasRequest(
      "GET",
      `/api/v1/accounts/balance/${sourceId}`,
    );
    const available = Number((balance as any)?.data?.availableBalance ?? 0);
    console.log(
      `[reward-flow] MASTER available balance: ₦${(available / 100).toFixed(2)} (${available} kobo).`,
    );
    if (available < 100_000) {
      console.error(
        "[reward-flow] ✗ MASTER account is NOT funded with at least ₦1,000 — top it up in the Anchor sandbox (Deposit Accounts → Simulate Transfer) before testing.",
      );
      process.exit(1);
    }
  } catch (error) {
    console.error("[reward-flow] ✗ Could not fetch MASTER balance:", error);
    console.error(
      "[reward-flow]   Confirm ANCHOR_REWARDS_SOURCE_ACCOUNT_ID is a real DepositAccount id in your org.",
    );
    process.exit(1);
  }
}

async function waitForPendingPromoRow(
  userId: string,
  timeoutMs: number,
): Promise<{ id: string; baasRef: string }> {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    const promo = await prisma.transaction.findFirst({
      where: { userId, type: "promo_credit", status: "pending" },
      orderBy: { createdAt: "desc" },
    });
    if (promo?.baasRef) return { id: promo.id, baasRef: promo.baasRef };
    console.log("[reward-flow] …waiting for pending promo_credit row…");
    await sleep(5_000);
  }
  console.error(
    "[reward-flow] ✗ Timed out waiting for the webhook to create the reward. Did you Simulate Transfer to the printed NUBAN?",
  );
  process.exit(1);
}

async function waitForCompletion(promo: {
  id: string;
  baasRef: string;
}): Promise<void> {
  const started = Date.now();
  let status = "UNKNOWN";
  while (Date.now() - started < Number(process.env.WAIT_TIMEOUT_MS ?? 180_000)) {
    const reward = await baasRequest(
      "GET",
      `/api/v1/rewards/${promo.baasRef}`,
    );
    status = String((reward as any)?.data?.attributes?.status);
    console.log(`[reward-flow] Reward ${promo.baasRef} status: ${status}`);
    if (status === "COMPLETED" || status === "FAILED") break;
    await sleep(5_000);
  }
  if (status !== "COMPLETED") {
    console.error(
      `[reward-flow] ✗ Reward did not reach COMPLETED (final status: ${status}).`,
    );
    process.exit(1);
  }
}

async function runSettlement(): Promise<void> {
  const result = await runRewardReconciliation(
    { body: {} } as any,
    resStub as any,
  );
  // sendSuccess/sendError have already flushed the response; the runner's
  // return is void, so confirm settlement by re-reading the DB below.
  await result;
}

async function assertSettled(
  userId: string,
  before: WalletsSnapshot,
): Promise<void> {
  const after = await snapshotWallets(userId);
  const spendDelta = after.spend - before.spend;
  const otherDelta =
    after.savings + after.emergency + after.flex - before.savings - before.emergency - before.flex;

  const promo = await prisma.transaction.findMany({
    where: { userId, type: "promo_credit" },
    select: { status: true, amount: true },
  });

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { waitlistBonusCreditedAt: true },
  });

  let ok = true;
  if (spendDelta !== 1000) {
    console.error(
      `[reward-flow] ✗ Spend wallet delta = ₦${spendDelta}, expected ₦1000.`,
    );
    ok = false;
  }
  if (otherDelta !== 0) {
    console.error(
      `[reward-flow] ✗ Non-Spend wallet delta = ₦${otherDelta}, expected ₦0 (bonus must bypass the split).`,
    );
    ok = false;
  }
  if (promo.length !== 1 || promo[0]?.status !== "success") {
    console.error(
      `[reward-flow] ✗ Expected exactly 1 success promo_credit row, got ${JSON.stringify(promo)}.`,
    );
    ok = false;
  }
  if (!user?.waitlistBonusCreditedAt) {
    console.error("[reward-flow] ✗ waitlistBonusCreditedAt is not set.");
    ok = false;
  }

  if (ok) {
    console.log(
      "[reward-flow] ✓ Spend +₦1,000 only; promo_credit marked success; claim set.",
    );
  } else {
    process.exit(1);
  }
}

async function snapshotWallets(userId: string): Promise<WalletsSnapshot> {
  const wallets = await prisma.wallet.findMany({
    where: { userId },
    select: { type: true, balance: true },
  });
  const balanceOf = (t: string) =>
    Number(wallets.find((w) => w.type === t)?.balance ?? 0);
  return {
    spend: balanceOf("spend"),
    savings: balanceOf("savings"),
    emergency: balanceOf("emergency"),
    flex: balanceOf("flex"),
  };
}

type WalletsSnapshot = {
  spend: number;
  savings: number;
  emergency: number;
  flex: number;
};

async function logicChecks(eligibleUserId: string): Promise<void> {
  // ── Check A: a SECOND deposit for the eligible user must not re-award ─────
  const second = await webhookService.processAnchorDepositWebhook(
    buildInboundWebhook(testBaasAccountId, 5000_00, `test-${Date.now()}-second`),
  );
  const secondPromoCount = await prisma.transaction.count({
    where: { userId: eligibleUserId, type: "promo_credit" },
  });
  if ((second as any).bonusStatus !== undefined || secondPromoCount !== 1) {
    console.error(
      "[reward-flow] ✗ Second deposit triggered a reward (bonusStatus / promo count).",
    );
    process.exit(1);
  }
  console.log("[reward-flow] ✓ Second deposit did not re-award.");

  // ── Check B: a FIRST deposit for a non-eligible user must not award ──────
  const notEligibleEmail = `not-eligible-${Date.now()}@pocketwise.test`;
  await prisma.waitlist.create({
    data: { email: notEligibleEmail, isEligibleForBonus: false },
  });
  const notEligibleUserId = await setupEligibleUser(
    notEligibleEmail,
    `noteligible${Date.now()}`,
    `fake-acc-${Date.now()}`,
  );
  const first = await webhookService.processAnchorDepositWebhook(
    buildInboundWebhook(
      `fake-acc-${Date.now()}`,
      5000_00,
      `test-${Date.now()}-noteligible`,
    ),
  );
  const notEligiblePromo = await prisma.transaction.findMany({
    where: { userId: notEligibleUserId, type: "promo_credit" },
  });
  if ((first as any).bonusStatus !== undefined || notEligiblePromo.length !== 0) {
    console.error(
      "[reward-flow] ✗ Non-eligible user triggered a reward (bonusStatus / promo rows).",
    );
    process.exit(1);
  }
  console.log("[reward-flow] ✓ Non-eligible (101st+) user got no reward.");
}

async function main(): Promise<void> {
  const logicCheckOnly = process.argv.includes("--logic-check");

  if (logicCheckOnly) {
    const user = await prisma.user.findUnique({ where: { email: testEmail } });
    if (!user) {
      console.error("[reward-flow] No test user yet — run without --logic-check first.");
      process.exit(1);
    }
    await logicChecks(user.id);
    return;
  }

  if (!testEmail || !testBaasAccountId) {
    console.error(
      "[reward-flow] TEST_WAITLIST_EMAIL and TEST_BAAS_ACCOUNT_ID are required.",
    );
    process.exit(1);
  }

  await checkPreconditions();

  // Flag the test email as eligible (mirrors scripts/flag-waitlist-eligible.ts
  // but targeted, so the sandbox test never depends on cohort position).
  const waitlist = await prisma.waitlist.upsert({
    where: { email: testEmail },
    update: { isEligibleForBonus: true },
    create: { email: testEmail, isEligibleForBonus: true },
  });
  console.log(
    `[reward-flow] Waitlist entry ${waitlist.id} flagged as eligible.`,
  );

  const userId = await setupEligibleUser(
    testEmail,
    process.env.TEST_USERNAME ?? "bonus_test_user",
    testBaasAccountId,
  );
  // Reset the claim so this script can be re-run on the same user; the very
  // first deposit after reset is the one that should (re)claim the bonus.
  await prisma.user.updateMany({
    where: { id: userId },
    data: { waitlistBonusCreditedAt: null },
  });

  const before = await snapshotWallets(userId);

  try {
    const accountNumber = await getAccountNumber(testBaasAccountId);
    console.log("[reward-flow] ============================================");
    console.log(
      `[reward-flow] MANUAL STEP: Simulate Transfer ₦5,000 to virtual account`,
    );
    console.log(
      `[reward-flow]   ${accountNumber?.attributes?.accountNumber ?? "(fetch failed — see NUBAN on dashboard)"}`,
    );
    console.log("[reward-flow] ============================================");
  } catch (error) {
    console.warn("[reward-flow] Could not fetch NUBAN:", error);
  }

  // The webhook handler claims + creates the Anchor reward on the first
  // deposit; wait for the pending promo_credit row it leaves behind.
  const promo = await waitForPendingPromoRow(
    userId,
    Number(process.env.WAIT_TIMEOUT_MS ?? 180_000),
  );

  await waitForCompletion(promo);

  await runSettlement();
  await assertSettled(userId, before);

  console.log("[reward-flow] ✓ Real deposit flow passed.");
  if (process.argv.includes("--logic-check")) {
    await logicChecks(userId);
  }
}

main().catch((error) => {
  console.error("[reward-flow] Failed:", error);
  process.exit(1);
});