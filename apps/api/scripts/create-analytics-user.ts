
import "dotenv/config";
import bcrypt from "bcrypt";
import prisma from "../src/lib/prisma";

async function main() {
    const email = process.env.ANALYTICS_INITIAL_EMAIL;
    const name = process.env.ANALYTICS_INITIAL_NAME;
    const password = process.env.ANALYTICS_INITIAL_PASSWORD;

    if (!email || !name || !password) {
        throw new Error("Missing Analytics user environment variables");
    }

    const existingUser = await prisma.analyticsUser.findUnique({
        where: { email },
    });

    if (existingUser) {
        throw new Error("An Analytics user with this email already exists");
    }

    const passwordHash = await bcrypt.hash(password, 12);

    const user = await prisma.analyticsUser.create({
        data: {
            email: email.toLowerCase().trim(),
            name,
            passwordHash,
        },
    });

    console.log("Analytics user created:", user.email);
}

main()
    .catch(console.error)
    .finally(async () => {
        await prisma.$disconnect();
    });
