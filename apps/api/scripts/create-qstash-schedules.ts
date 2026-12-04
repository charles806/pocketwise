import "dotenv/config";
import { qstashClient } from "../src/features/queue/qstash.js";

// TEST_WAITLIST_EMAIL=charlestech233@gmail.com TEST_BAAS_ACCOUNT_ID=178933565331848-anc_acc npx tsx scripts/test-reward-flow.ts

// Schedules MUST point at the deployed API, not the local .env base.
const BASE = process.env.APP_BASE_URL;
if (!BASE) {
  throw new Error("APP_BASE_URL is not set in environment variables");
}

const keepAliveSecret = process.env.KEEP_ALIVE_SECRET;
if (!keepAliveSecret) {
  throw new Error("KEEP_ALIVE_SECRET is not set in environment variables");
}

const normalizedBase = BASE.replace(/\/+$/, "");

type ScheduleSpec = {
  label: string;
  destination: string;
  cron: string;
};

// retries: 0 — dispatchers are idempotent and re-fire on their own cadence
// (5-min / hourly / weekly), so QStash must NOT compound a failed tick
// (e.g. a 503 from a rate-limit day would otherwise inflate retry traffic).
const specs: ScheduleSpec[] = [
  {
    label: "auto-contribute-dispatch",
    destination: `${normalizedBase}/api/internal/jobs/auto-contribute/dispatch`,
    cron: "0 6 * * 1",
  },
  {
    label: "weekly-summary-dispatch",
    destination: `${normalizedBase}/api/internal/jobs/weekly-summary/dispatch`,
    cron: "0 8 * * 1",
  },
  {
    label: "goal-completion-dispatch",
    destination: `${normalizedBase}/api/internal/jobs/goal-completion/dispatch`,
    cron: "0 * * * *",
  },
  {
    label: "reconciliation-dispatch",
    destination: `${normalizedBase}/api/internal/jobs/reconciliation/dispatch`,
    cron: "*/5 * * * *",
  },
  {
    label: "analytics-snapshot-dispatch",
    destination: `${normalizedBase}/api/internal/jobs/analytics-snapshot/dispatch`,
    // 12:05 AM Africa/Lagos = 23:05 UTC (Lagos is UTC+1)
    cron: "5 23 * * *",
  },
];

async function main(): Promise<void> {
  const existing = await qstashClient.schedules.list();

  for (const spec of specs) {
    const match = existing.find(
      (schedule) =>
        (schedule.label ?? "").includes(spec.label.split("-")[0]) ||
        schedule.destination?.includes(spec.destination),
    );

    const request = {
      destination: spec.destination,
      cron: spec.cron,
      method: "GET" as const,
      retries: 0,
      headers: {
        "x-keep-alive-secret": keepAliveSecret,
      },
      label: spec.label,
    };

    if (match) {
      await qstashClient.schedules.create({
        ...request,
        scheduleId: match.scheduleId,
      });
      console.log(`Updated existing schedule: ${spec.label} (${match.scheduleId})`);
      continue;
    }

    const created = await qstashClient.schedules.create(request);
    console.log(`Created ${spec.label}:`, created.scheduleId);
  }

  const after = await qstashClient.schedules.list();
  console.log("\nCurrent schedules:");
  for (const schedule of after) {
    console.log(
      `- ${schedule.label ?? "(unlabeled)"} | cron=${schedule.cron} | ${schedule.destination ?? "(no destination)"}`,
    );
  }
}

main().catch((error) => {
  console.error("Failed to create schedules:", error);
  process.exit(1);
});
