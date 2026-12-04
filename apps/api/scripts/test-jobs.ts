import "dotenv/config";
import {
  isQstashConfigured,
  qstashClient,
} from "../src/features/queue/qstash.js";
import {
  getWeekStart,
  toIsoDateStamp,
} from "../src/features/queue/queue-utils.js";

// ─────────────────────────────────────────────────────────────────────────────
// QStash job test CLI
//
// Drives the REAL pipeline: dispatchers + QStash-signed runners. QStash will
// only deliver to a publicly reachable URL, so "local" testing needs a tunnel.
//
// 1. Start a tunnel to your local API:
//      cloudflared tunnel --url http://localhost:1000
//    → copy the https://<id>.trycloudflare.com URL.
//
// 2. Start the API in another terminal bound to that exact URL (an env var
//    beats .env), because the runner URLs are built from APP_BASE_URL and the
//    QStash signature is verified against the same origin:
//      APP_BASE_URL=https://<id>.trycloudflare.com npm run dev
//
// 3. Run a job:
//      npx tsx scripts/test-jobs.ts --base https://<id>.trycloudflare.com \
//        --job weekly-summary --userId <id>
//      npx tsx scripts/test-jobs.ts --base https://<id>.trycloudflare.com \
//        --job auto-contribute --goalId <id> --userId <id> [--weekStart 2026-08-24]
//      npx tsx scripts/test-jobs.ts --base https://<id>.trycloudflare.com \
//        --job goal-completion --goalId <id> --userId <id>
//
//    or trigger a dispatcher (fan-out, requires KEEP_ALIVE_SECRET):
//      npx tsx scripts/test-jobs.ts --base https://<id>.trycloudflare.com --dispatch weekly-summary
//
//    Dry-run any of the above with `--dry-run` to preview without publishing.
//
// Jobs have real side effects (money moves, notifications). Use a disposable
// test user/goal.
// ─────────────────────────────────────────────────────────────────────────────

const RUN_PATHS: Record<string, string> = {
  "auto-contribute": "/api/internal/jobs/auto-contribute/run",
  "goal-completion": "/api/internal/jobs/goal-completion/run",
  "weekly-summary": "/api/internal/jobs/weekly-summary/run",
};

const DISPATCH_PATHS: Record<string, string> = {
  "auto-contribute": "/api/internal/jobs/auto-contribute/dispatch",
  "goal-completion": "/api/internal/jobs/goal-completion/dispatch",
  "weekly-summary": "/api/internal/jobs/weekly-summary/dispatch",
};

type CliArgs = {
  base?: string;
  job?: string;
  dispatch?: string;
  goalId?: string;
  userId?: string;
  weekStart?: string;
  dryRun?: boolean;
};

function printHelp(): void {
  console.log(`
test-jobs — exercise the QStash job pipeline

USAGE
  npx tsx scripts/test-jobs.ts --base <https-url> (--job <job> [--goalId id] [--userId id] [--weekStart YYYY-MM-DD] | --dispatch <job>) [--dry-run]

OPTIONS
  --base <url>       Public tunnel/prod base URL (https://..., never localhost)
  --job <job>        Publish one signed message to a runner:
                     auto-contribute | goal-completion | weekly-summary
  --dispatch <job>   Hit a dispatcher behind x-keep-alive-secret (fan-out)
  --goalId <id>      Required for auto-contribute and goal-completion
  --userId <id>      Required for all three jobs
  --weekStart        Defaults to the current week's Monday (auto-contribute)
  --dry-run          Print what would happen without publishing
  -h, --help         Show this help

EXAMPLES
  npx tsx scripts/test-jobs.ts --base https://x.trycloudflare.com --job weekly-summary --userId u123 --dry-run
  npx tsx scripts/test-jobs.ts --base https://x.trycloudflare.com --job auto-contribute --goalId g123 --userId u123
  npx tsx scripts/test-jobs.ts --base https://x.trycloudflare.com --dispatch weekly-summary
`);
}

function parseArgs(argv: string[]): CliArgs {
  const args: CliArgs = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    switch (arg) {
      case "--base":
        args.base = argv[++i];
        break;
      case "--job":
        args.job = argv[++i];
        break;
      case "--dispatch":
        args.dispatch = argv[++i];
        break;
      case "--goalId":
        args.goalId = argv[++i];
        break;
      case "--userId":
        args.userId = argv[++i];
        break;
      case "--weekStart":
        args.weekStart = argv[++i];
        break;
      case "--dry-run":
        args.dryRun = true;
        break;
      case "-h":
      case "--help":
        printHelp();
        process.exit(0);
        break;
      default:
        console.error(`Unknown argument: ${arg}`);
        printHelp();
        process.exit(1);
    }
  }
  return args;
}

function requireHttpsBase(base?: string): string {
  if (!base) {
    console.error(
      "Missing --base. QStash cannot reach localhost — pass your tunnel URL:",
    );
    console.error("  cloudflared tunnel --url http://localhost:1000");
    console.error(
      "and start the API with APP_BASE_URL=<that URL> npm run dev",
    );
    process.exit(1);
  }
  if (!base.startsWith("https://")) {
    console.error(`--base must start with https:// (got "${base}")`);
    process.exit(1);
  }
  if (/localhost|127\.0\.0\.1|0\.0\.0\.0/.test(base)) {
    console.error(
      `QStash cannot deliver to "${base}". Use a public tunnel URL (ngrok/cloudflared).`,
    );
    process.exit(1);
  }
  return base.replace(/\/+$/, "");
}

async function runJob(args: CliArgs, base: string): Promise<void> {
  const job = args.job;
  if (!job || !RUN_PATHS[job]) {
    console.error(`Unknown --job. Valid: ${Object.keys(RUN_PATHS).join(", ")}`);
    process.exit(1);
  }

  let body: Record<string, string>;
  switch (job) {
    case "auto-contribute": {
      if (!args.goalId || !args.userId) {
        console.error("--job auto-contribute requires --goalId and --userId");
        process.exit(1);
      }
      body = {
        goalId: args.goalId,
        userId: args.userId,
        weekStart: args.weekStart ?? toIsoDateStamp(getWeekStart()),
      };
      break;
    }
    case "goal-completion": {
      if (!args.goalId || !args.userId) {
        console.error("--job goal-completion requires --goalId and --userId");
        process.exit(1);
      }
      body = { goalId: args.goalId, userId: args.userId };
      break;
    }
    case "weekly-summary": {
      if (!args.userId) {
        console.error("--job weekly-summary requires --userId");
        process.exit(1);
      }
      body = { userId: args.userId };
      break;
    }
    default:
      return;
  }

  if (!isQstashConfigured()) {
    console.error(
      "QStash keys missing (QSTASH_TOKEN, QSTASH_CURRENT_SIGNING_KEY, QSTASH_NEXT_SIGNING_KEY) — the runner will reject the request.",
    );
    process.exit(1);
  }

  const url = `${base}${RUN_PATHS[job]}`;
  console.log(`[test-jobs] Publish ${job} → ${url}`);
  console.log(`[test-jobs] Body: ${JSON.stringify(body)}`);

  if (args.dryRun) {
    console.log("[test-jobs] DRY RUN — not publishing.");
    return;
  }

  const message = await qstashClient.publishJSON({
    url,
    body,
    retries: 0,
  });
  console.log(`[test-jobs] Published. messageId=${message.messageId}`);
}

async function dispatch(args: CliArgs, base: string): Promise<void> {
  const job = args.dispatch;
  if (!job || !DISPATCH_PATHS[job]) {
    console.error(
      `Unknown --dispatch. Valid: ${Object.keys(DISPATCH_PATHS).join(", ")}`,
    );
    process.exit(1);
  }

  const secret = process.env.KEEP_ALIVE_SECRET;
  if (!secret) {
    console.error("KEEP_ALIVE_SECRET is not set in environment variables");
    process.exit(1);
  }

  const url = `${base}${DISPATCH_PATHS[job]}`;
  console.log(`[test-jobs] Dispatch ${job} → ${url}`);
  console.warn(
    "[test-jobs] WARNING: dispatch fans out real messages that will run here.",
  );

  if (args.dryRun) {
    console.log("[test-jobs] DRY RUN — not dispatching.");
    return;
  }

  const res = await fetch(url, {
    headers: { "x-keep-alive-secret": secret },
  });
  const text = await res.text();
  console.log(`[test-jobs] ${res.status} ${text}`);
}

async function main(): Promise<void> {
  const args = parseArgs(process.argv.slice(2));
  const base = requireHttpsBase(args.base);

  if (args.dispatch) {
    await dispatch(args, base);
    return;
  }
  if (args.job) {
    await runJob(args, base);
    return;
  }
  printHelp();
}

main().catch((error) => {
  console.error("[test-jobs] Failed:", error);
  process.exit(1);
});