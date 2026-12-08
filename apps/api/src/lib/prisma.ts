import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import "dotenv/config";

const adapter = new PrismaPg(
  { connectionString: process.env.DATABASE_URL },
  {
    onPoolError: (error) => {
      console.error("[PostgreSQL Pool Error]:", error);
    },
    onConnectionError: (error) => {
      console.error("[PostgreSQL Connection Error]:", error);
    },
  },
);

// Parse a positive-milliseconds env override, falling back to `fallback` on
// missing/invalid/non-positive values so a typo can never make Prisma throw
// "Invalid value ... needs to be greater than 0" at startup.
function envMs(name: string, fallback: number): number {
  const raw = process.env[name];
  if (raw === undefined || raw.trim() === "") return fallback;
  const parsed = Number(raw);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

// Interactive transactions default to maxWait=2000ms / timeout=5000ms in
// Prisma. That is too tight for our `SELECT ... FOR UPDATE` transfer flows
// running against a remote, autoscaling Postgres (Neon) on serverless: a slow
// round trip or a lock wait makes Prisma throw P2028 ("Unable to start a
// transaction in the given time" / "A query cannot be executed on an expired
// transaction"). Raise the defaults so short-lived, well-scoped transactions
// don't time out; per-call `$transaction(fn, { timeout, maxWait })` overrides
// still win. Tunable via env without a redeploy of logic.
const transactionOptions = {
  maxWait: envMs("PRISMA_TX_MAX_WAIT_MS", 10_000),
  timeout: envMs("PRISMA_TX_TIMEOUT_MS", 20_000),
};

const prisma = new PrismaClient({ adapter, transactionOptions });

export default prisma;
