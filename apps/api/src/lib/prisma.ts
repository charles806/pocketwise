import { PrismaClient } from "../generated/prisma/client/index.js";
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

const prisma = new PrismaClient({ adapter });

export default prisma;
