import { PrismaClient } from "@prisma/client";
import "dotenv/config";

// Use the direct (non-pooled) connection to avoid P2028 "Transaction not found"
// errors on interactive transactions (FOR UPDATE locks, atomic claims) that break
// over the Neon `-pooler` endpoint.
// In Prisma 7, datasource URLs are configured in prisma.config.ts
const prisma = new PrismaClient();

export default prisma;
