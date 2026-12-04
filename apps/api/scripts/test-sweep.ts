import "dotenv/config";
import crypto from "crypto";
import prisma from "../src/lib/prisma.js";
import {
  settleOutboundTransfer,
  sweepStalePendingTransfers,
} from "../src/services/transfer-settlement.service.js";

// Manual sandbox test for the transfer settlement core + sweep.
//
// Verifies the sweep against a REAL completed Anchor transfer id by
// fabricating a stale PENDING debit row for an existing DB user, then cleaning
// up the rows it created. Idempotency is also spot-checked by calling the
// sweep twice (the second pass must settle/skip nothing new).
//
// Run: npx tsx scripts/test-sweep.ts

const COMPLETED_TRANSFER_ID = process.env.ANCHOR_TEST_TRANSFER_ID ?? "";

async function main(): Promise<void> {
  if (!COMPLETED_TRANSFER_ID) {
    console.error(
      "[test-sweep] Set ANCHOR_TEST_TRANSFER_ID to a COMPLETED Anchor transfer id (e.g. from test-anchor-transfer).",
    );
    process.exit(1);
  }

  const user = await prisma.user.findFirst({
    select: { id: true, email: true, firstName: true, lastName: true },
  });
  if (!user) {
    console.error("[test-sweep] No user found in DB — cannot fabricate a transfer");
    process.exit(1);
  }

  const spendWallet = await prisma.wallet.findUnique({
    where: { userId_type: { userId: user.id, type: "spend" } },
  });
  if (!spendWallet) {
    console.error("[test-sweep] User has no spend wallet");
    process.exit(1);
  }

  console.log(
    `[test-sweep] Using user ${user.id} (${user.email}) wallet ${spendWallet.id} balance ${spendWallet.balance}`,
  );

  const fabricated = await prisma.transaction.create({
    data: {
      userId: user.id,
      walletId: spendWallet.id,
      type: "transfer",
      amount: -5000,
      reason: "sweep test",
      status: "pending",
      baasRef: COMPLETED_TRANSFER_ID,
      reference: crypto.randomUUID(),
    },
  });
  console.log(`[test-sweep] Fabricated pending debit: ${fabricated.id}`);

  // Force old so the sweep's 3-minute grace applies.
  await prisma.transaction.update({
    where: { id: fabricated.id },
    data: { createdAt: new Date(Date.now() - 10 * 60_000) },
  });

  console.log("[test-sweep] Running sweep (pass 1)…");
  const first = await sweepStalePendingTransfers({ limit: 10 });
  console.log("[test-sweep] Pass 1 summary:", first);

  const after = await prisma.transaction.findUnique({
    where: { id: fabricated.id },
  });
  console.log(`[test-sweep] Fabricated txn status after pass 1: ${after?.status}`);

  console.log("[test-sweep] Running sweep (pass 2, must be idempotent)…");
  const second = await sweepStalePendingTransfers({ limit: 10 });
  console.log("[test-sweep] Pass 2 summary:", second);

  // Cleanup: remove the rows created by this test.
  await prisma.transaction.deleteMany({
    where: {
      OR: [{ id: fabricated.id }, { reference: { startsWith: "sweep-test" } }],
    },
  });
  console.log("[test-sweep] Cleaned up fabricated rows");
}

main()
  .catch((error) => {
    console.error("[test-sweep] Failed:", error);
    process.exit(1);
  });