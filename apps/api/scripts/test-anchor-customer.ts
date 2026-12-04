import "dotenv/config";
import {
  baasRequest,
  createCustomer,
  getDepositAccount,
  upgradeCustomerKYC,
  createDepositAccount,
} from "../src/lib/baas.js";

// ─────────────────────────────────────────────────────────────────────────────
// Anchor test CLI
//
// Manual testing only — NOT part of the app's request flow.
//
// TWO MODES:
//
// 1) Create customer (default, when ANCHOR_TEST_CUSTOMER_ID is NOT set).
//    Creates a real customer in the Anchor sandbox/production (whichever
//    ANCHOR_BASE_URL points at) using fake but realistic Nigerian data, then
//    prints the full created customer.
//
// 2) Upgrade customer KYC (when ANCHOR_TEST_CUSTOMER_ID IS set). Calls
//    upgradeCustomerKYC on an existing Anchor sandbox customer, using a fake
//    BVN (Anchor's sandbox accepts test BVNs, e.g. "22222222200"). The name
//    and phone on the BVN would need to match the customer for validation,
//    but the request itself is accepted asynchronously.
//
// 3) Create deposit account (when ANCHOR_TEST_ACCOUNT_CUSTOMER_ID IS set).
//    Calls createDepositAccount on an existing KYC-completed Anchor sandbox
//    customer, prints the returned deposit account id, then fetches the full
//    account to confirm its customer relationship.
//
// Credentials come from .env (ANCHOR_BASE_URL, ANCHOR_API_KEY) — never
// hardcoded. Test data defaults to a unique email/phone per run (Anchor enforces
// per-org uniqueness). Override create-customer fields with env vars:
//   ANCHOR_TEST_PHONE=<234 + 10 digits, no + or leading 0>
//   ANCHOR_TEST_EMAIL, ANCHOR_TEST_FIRST_NAME, ANCHOR_TEST_LAST_NAME
// Override the KYC target customer with:
//   ANCHOR_TEST_CUSTOMER_ID=<anchor customer id>
// Override the deposit-account target customer with:
//   ANCHOR_TEST_ACCOUNT_CUSTOMER_ID=<anchor customer id>
//
// Run:
//   npx tsx scripts/test-anchor-customer.ts
//   ANCHOR_TEST_CUSTOMER_ID=1788219303395525-anc_ind_cst \
//     npx tsx scripts/test-anchor-customer.ts
//   ANCHOR_TEST_ACCOUNT_CUSTOMER_ID=1788220289078532-anc_ind_cst \
//     npx tsx scripts/test-anchor-customer.ts
// ─────────────────────────────────────────────────────────────────────────────

const TEST_BVN = "22222222200";
const TEST_DATE_OF_BIRTH = "1996-03-20";
const TEST_GENDER = "Female";

const TEST_USER_ID = `manual-test-${Date.now()}`;

const suffix = String(Date.now()).slice(-2);
const TEST_CUSTOMER = {
  firstName: process.env.ANCHOR_TEST_FIRST_NAME ?? "Chidi",
  lastName: process.env.ANCHOR_TEST_LAST_NAME ?? "Okafor",
  email:
    process.env.ANCHOR_TEST_EMAIL ??
    `chidi.okafor.test.${Date.now()}@example.com`,
  phoneNumber: process.env.ANCHOR_TEST_PHONE ?? `23470612345${suffix}`,
  addressLine1: "12 Admiralty Way, Lekki Phase 1",
  city: "Lagos",
  state: "Lagos",
  postalCode: "106104",
};

async function runUpgradeKyc(anchorCustomerId: string): Promise<void> {
  console.log(`[test-anchor-customer] Upgrading KYC for ${anchorCustomerId}...`);
  const data = await upgradeCustomerKYC(anchorCustomerId, {
    bvn: TEST_BVN,
    dateOfBirth: TEST_DATE_OF_BIRTH,
    gender: TEST_GENDER,
  });

  console.log(
    `KYC upgrade initiated successfully, Anchor Customer ID: ${anchorCustomerId}`,
  );
  console.log("[test-anchor-customer] Full response:");
  console.log(JSON.stringify(data, null, 2));
}

async function runCreateCustomer(): Promise<void> {
  console.log("[test-anchor-customer] Creating customer...");
  const anchorId = await createCustomer(TEST_USER_ID, TEST_CUSTOMER);

  console.log(
    `Customer created successfully, Anchor ID: ${anchorId}`,
  );

  console.log("[test-anchor-customer] Fetching full created customer...");
  const full = await baasRequest("GET", `/api/v1/customers/${anchorId}`);
  console.log("[test-anchor-customer] Full response:");
  console.log(JSON.stringify(full, null, 2));
}

async function runCreateDepositAccount(anchorCustomerId: string): Promise<void> {
  console.log(
    `[test-anchor-customer] Creating deposit account for ${anchorCustomerId}...`,
  );
  const accountId = await createDepositAccount(anchorCustomerId, TEST_USER_ID);

  console.log(`Deposit account created successfully, Anchor ID: ${accountId}`);

  console.log("[test-anchor-customer] Fetching full deposit account...");
  const full = await getDepositAccount(accountId);
  console.log("[test-anchor-customer] Full response:");
  console.log(JSON.stringify(full, null, 2));
}

async function main(): Promise<void> {
  const accountCustomerId = process.env.ANCHOR_TEST_ACCOUNT_CUSTOMER_ID;

  if (accountCustomerId) {
    await runCreateDepositAccount(accountCustomerId);
    return;
  }

  const targetId = process.env.ANCHOR_TEST_CUSTOMER_ID;

  if (targetId) {
    await runUpgradeKyc(targetId);
    return;
  }

  await runCreateCustomer();
}

main().catch((error) => {
  console.error("[test-anchor-customer] Failed:", error);
  process.exit(1);
});