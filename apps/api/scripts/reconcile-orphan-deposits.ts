import "dotenv/config";
import { sweepOrphanDeposits } from "../src/services/deposit-reconciliation.service.js";

// ─────────────────────────────────────────────────────────────────────────────
// One-time orphaned-deposit recovery + audit.
//
// Finds money sitting in a user's Anchor deposit account that was never
// credited to their Pocketwise wallets (lost `nip.inbound.completed` webhook,
// sandbox-seeded funds, transient processing errors) and — unless DRY_RUN is
// set — credits it using the SAME default split the deposit webhook uses
// (50/30/10/10 → spend/savings/emergency/flex).
//
// USAGE
//   DRY_RUN=1 npx tsx scripts/reconcile-orphan-deposits.ts   # audit only
//   npx tsx scripts/reconcile-orphan-deposits.ts             # apply credits
//
// The same logic runs automatically every 5 minutes inside the reconciliation
// QStash job (sweepOrphanDeposits in reconciliation.ts), so this script is
// only needed to backfill before a deploy or to inspect current state.
// ─────────────────────────────────────────────────────────────────────────────

const DRY_RUN = process.env.DRY_RUN === "1";

async function main(): Promise<void> {
  console.log(
    `[deposit-recon] ${DRY_RUN ? "DRY RUN — no changes will be written" : "LIVE — credits will be applied"}`,
  );

  const result = await sweepOrphanDeposits({ limit: 5000, dryRun: DRY_RUN });

  console.log("\n[deposit-recon] Per-user audit:");
  if (result.candidates.length === 0) {
    console.log("  (no users with an Anchor account on a settled book)");
  }
  for (const c of result.candidates) {
    console.log(
      `  ${c.email.padEnd(36)} anchor=₦${c.anchorBalanceNaira.toFixed(2).padStart(9)} ` +
        `wallets=₦${c.walletSumNaira.toFixed(2).padStart(9)} delta=₦${c.deltaNaira.toFixed(2).padStart(9)} → ${c.action}`,
    );
  }

  console.log(
    `\n[deposit-recon] Checked ${result.checked}, credited ${result.credited}, ` +
      `skipped ${result.skipped}, short ${result.short}, failed ${result.failed}.`,
  );
}

main()
  .catch((error) => {
    console.error("[deposit-recon] Failed:", error);
    process.exit(1);
  });