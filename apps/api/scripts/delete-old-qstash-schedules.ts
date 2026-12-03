import { Client } from "@upstash/qstash";

// ─────────────────────────────────────────────────────────────────────────────
// ONE-OFF: Delete the schedules that were created on the OLD QStash account
// (eu-central-1) after migrating to the new account. The old schedules kept
// firing dispatch requests (and consuming the old account's daily quota, and
// would double-dispatch against the same prod routes), so they must be purged.
//
// Run:
//   npx tsx scripts/delete-old-qstash-schedules.ts
//
// Credentials for the OLD account come from these env vars (override inline if
// they are no longer in .env, which now points at the new account):
//   OLD_QSTASH_URL=https://qstash-eu-central-1.upstash.io \
//   OLD_QSTASH_TOKEN=<old-token> \
//   npx tsx scripts/delete-old-qstash-schedules.ts
//
// SAFETY: pass DRY_RUN=1 to only list what would be deleted.
// ─────────────────────────────────────────────────────────────────────────────

const OLD_URL =
  process.env.OLD_QSTASH_URL ?? "https://qstash-eu-central-1.upstash.io";
const OLD_TOKEN = process.env.OLD_QSTASH_TOKEN;

const DRY_RUN = process.env.DRY_RUN === "1";

if (!OLD_TOKEN) {
  console.error(
    "OLD_QSTASH_TOKEN is required. Set it inline — .env now holds the NEW account's token, not the old one.",
  );
  process.exit(1);
}

const oldClient = new Client({ token: OLD_TOKEN, baseUrl: OLD_URL });

async function main(): Promise<void> {
  const schedules = await oldClient.schedules.list();
  console.log(
    `Found ${schedules.length} schedule(s) on OLD account (${OLD_URL})${DRY_RUN ? " [DRY RUN — nothing deleted]" : ""}:\n`,
  );

  for (const schedule of schedules) {
    console.log(
      `- ${schedule.label ?? "(unlabeled)"} | scheduleId=${schedule.scheduleId} | cron=${schedule.cron} | ${schedule.destination ?? "(no destination)"}`,
    );
  }

  if (DRY_RUN) return;

  if (schedules.length > 0) {
    for (const schedule of schedules) {
      if (schedule.scheduleId) {
        await oldClient.schedules.delete(schedule.scheduleId);
        console.log(`Deleted ${schedule.scheduleId} (${schedule.label ?? "unlabeled"})`);
      }
    }
  } else {
    console.log("No schedules to delete — old account already clean.");
  }

  const remaining = await oldClient.schedules.list();
  console.log(`\nRemaining schedules on old account: ${remaining.length}`);
  for (const schedule of remaining) {
    console.log(`- ${schedule.label ?? "(unlabeled)"} | ${schedule.scheduleId}`);
  }
}

main().catch((error) => {
  console.error("Failed to delete schedules:", error);
  process.exit(1);
});