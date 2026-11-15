import { PrismaClient } from "@prisma/client";
import "dotenv/config";

// Use the direct (non-pooled) connection to avoid P2028 "Transaction not found"
// errors on interactive transactions (FOR UPDATE locks, atomic claims) that break
// over the Neon `-pooler` endpoint.
// Prisma 7 reads from prisma.config.ts, but fall back to env var for deployments
// where the config isn't embedded in the generated client.
const connectionString = process.env.DIRECT_URL ?? process.env.DATABASE_URL;

const prisma = new PrismaClient({
  datasources: {
    db: { url: connectionString },
  },
});

export default prisma;
