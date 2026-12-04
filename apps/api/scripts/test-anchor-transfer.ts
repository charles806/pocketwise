import "dotenv/config";
import {
  baasRequest,
  createCounterParty,
  getCounterParty,
  initiateNIPTransfer,
} from "../src/lib/baas.js";

// ─────────────────────────────────────────────────────────────────────────────
// Anchor NIP transfer test CLI
//
// Manual testing only — NOT part of the app's request flow.
//
// Purpose: verify the shapes of the Anchor counterparty + transfer endpoints
// against what the code in lib/baas.ts and wallet.service.ts expects. Real
// webhook testing is blocked on KYB approval, so this exercises the two-step
// counterparty -> initiateNIPTransfer flow directly against the sandbox.
//
// The transfer needs a funded source deposit account. Fund it in the Anchor
// dashboard (Accounts -> Deposit Accounts -> Simulate Transfer) before running.
//
// Required env (from .env):
//   ANCHOR_BASE_URL, ANCHOR_API_KEY
//   ANCHOR_TEST_SOURCE_ACCOUNT_ID=<Anchor deposit account id to send FROM>
//
// Optional overrides:
//   ANCHOR_TEST_BANK_CODE            (default "000014" — Access Bank)
//   ANCHOR_TEST_ACCOUNT_NUMBER       (default "8111111147")
//   ANCHOR_TEST_ACCOUNT_NAME         (default "Ibrahim Adeyemi")
//   ANCHOR_TEST_AMOUNT_KOBO          (default 10000 = ₦100)
//   ANCHOR_TEST_REASON               (default "PocketWise sandbox transfer test")
//
// Run:
//   npx tsx scripts/test-anchor-transfer.ts
// ─────────────────────────────────────────────────────────────────────────────

const TEST_BANK_CODE = process.env.ANCHOR_TEST_BANK_CODE ?? "000014";
const TEST_ACCOUNT_NUMBER =
  process.env.ANCHOR_TEST_ACCOUNT_NUMBER ?? "8111111147";
const TEST_ACCOUNT_NAME =
  process.env.ANCHOR_TEST_ACCOUNT_NAME ?? "Ibrahim Adeyemi";
const SOURCE_ACCOUNT_ID = process.env.ANCHOR_TEST_SOURCE_ACCOUNT_ID;
const AMOUNT_IN_KOBO = Number(process.env.ANCHOR_TEST_AMOUNT_KOBO ?? 10_000);
const REASON =
  process.env.ANCHOR_TEST_REASON ?? "PocketWise sandbox transfer test";

async function main(): Promise<void> {
  if (!SOURCE_ACCOUNT_ID) {
    console.error(
      "[test-anchor-transfer] Set ANCHOR_TEST_SOURCE_ACCOUNT_ID to the deposit account to transfer FROM.",
    );
    process.exit(1);
  }

  if (!process.env.ANCHOR_BASE_URL || !process.env.ANCHOR_API_KEY) {
    console.error(
      "[test-anchor-transfer] ANCHOR_BASE_URL and ANCHOR_API_KEY must be set in .env",
    );
    process.exit(1);
  }

  // ── Step 1: create counterparty ────────────────────────────────────────────
  console.log(
    `[test-anchor-transfer] Creating counterparty (bank: ${TEST_BANK_CODE}, account: ${TEST_ACCOUNT_NUMBER}, name: ${TEST_ACCOUNT_NAME})...`,
  );
  const counterParty = await createCounterParty(
    TEST_BANK_CODE,
    TEST_ACCOUNT_NUMBER,
    TEST_ACCOUNT_NAME,
  );
  console.log("[test-anchor-transfer] createCounterParty() returned:", counterParty);

  console.log(
    "[test-anchor-transfer] Fetching counterparty back (full shape we rely on)...",
  );
  const rawCounterParty = await getCounterParty(counterParty.id);
  console.log("[test-anchor-transfer] Full GET /counterparties/:id response:");
  console.log(JSON.stringify(rawCounterParty, null, 2));

  // ── Step 2: initiate NIP transfer ──────────────────────────────────────────
  const reference = `pwtest${Date.now()}`; // lowercase alphanumeric, <100 chars
  console.log(
    `[test-anchor-transfer] Initiating NIP transfer of ${AMOUNT_IN_KOBO} kobo (₦${AMOUNT_IN_KOBO / 100})...`,
  );

  const transferId = await initiateNIPTransfer(
    SOURCE_ACCOUNT_ID,
    counterParty.id,
    AMOUNT_IN_KOBO,
    REASON,
    reference,
  );
  console.log("[test-anchor-transfer] initiateNIPTransfer() returned:", transferId);

  // The exported helper returns only the id; fetch the full transfer resource
  // to log the shape the webhook reconciliation will rely on.
  console.log(
    "[test-anchor-transfer] Verifying transfer (full shape we rely on)...",
  );
  const verified = await baasRequest(
    "GET",
    `/api/v1/transfers/verify/${transferId}`,
  );
  console.log("[test-anchor-transfer] Full GET /transfers/verify/:id response:");
  console.log(JSON.stringify(verified, null, 2));

  console.log(
    `[test-anchor-transfer] Done. Transfer id: ${transferId}, our reference: ${reference}`,
  );
}

main().catch((error) => {
  console.error("[test-anchor-transfer] Failed:", error);
  process.exit(1);
});