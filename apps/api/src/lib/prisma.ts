import { PrismaClient } from "@prisma/client";
import "dotenv/config";

// Use the direct (non-pooled) connection to avoid P2028 "Transaction not found"
// errors on interactive transactions (FOR UPDATE locks, atomic claims) that break
// over the Neon `-pooler` endpoint.
// Prisma 7 reads datasource URL from prisma.config.ts during generation.
const prisma = new PrismaClient();

export default prisma;
