import "dotenv/config";
import { qstashClient } from "../src/features/queue/qstash.js";

// ONE-OFF: remove duplicate QStash schedules created by repeated runs of
// create-qstash-schedules.ts. Keeps the first schedule per (label, destination)
// and deletes the rest.
//
// Run:
//   npx tsx scripts/delete-duplicate-qstash-schedules.ts            # dry run
//   DRY_RUN=0 npx tsx scripts/delete-duplicate-qstash-schedules.ts  # actually delete

const DRY_RUN = process.env.DRY_RUN !== "0";

async function main(): Promise<void> {
  const schedules = await qstashClient.schedules.list();
  console.log(`Found ${schedules.length} schedule(s) on current account${DRY_RUN ? " [DRY RUN]" : ""}:\n`);

  const seen = new Set<string>();
  const toDelete: string[] = [];

  for (const s of schedules) {
    const key = `${s.label ?? "(unlabeled)"}|${s.destination ?? ""}`;
    if (seen.has(key)) {
      toDelete.push(s.scheduleId!);
      console.log(`DUPLICATE -> delete ${s.scheduleId} | ${s.label ?? "(unlabeled)"} | ${s.destination ?? ""}`);
    } else {
      seen.add(key);
      console.log(`KEEP       ${s.scheduleId} | ${s.label ?? "(unlabeled)"} | ${s.destination ?? ""}`);
    }
  }

  if (DRY_RUN) {
    console.log(`\nDry run: would delete ${toDelete.length} schedule(s). Set DRY_RUN=0 to execute.`);
    return;
  }

  for (const id of toDelete) {
    await qstashClient.schedules.delete(id);
    console.log(`Deleted ${id}`);
  }
  console.log(`\nDeleted ${toDelete.length} duplicate(s).`);
}

main().catch((error) => {
  console.error("Failed:", error);
  process.exit(1);
});
