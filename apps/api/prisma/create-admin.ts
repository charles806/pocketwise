import "dotenv/config";
import readline from "readline";
import bcrypt from "bcrypt";
import prisma from "../src/lib/prisma.js";

// ─────────────────────────────────────────────────────────────────────────────
// One-time admin account creation.
//
// There is deliberately NO admin signup flow. Admin accounts are created only
// by running this script against the database — which means whoever creates
// them already has database access, so the signup endpoint would add attack
// surface without adding a trust boundary.
//
// Lives in prisma/ rather than scripts/ because apps/api/.gitignore ignores
// `scripts` — a script there would never be committed, so teammates could not
// run it to create their own account.
//
// Usage:
//   npm run admin:create -- --email you@pocketwise.xyz --name "Uche"
//   (prompts for the password, so it never lands in shell history)
//
// Re-running with an existing email resets that admin's password rather than
// failing, so a locked-out admin can be recovered without manual SQL.
// ─────────────────────────────────────────────────────────────────────────────

const BCRYPT_ROUNDS = 12; // matches auth.service.ts signup
const MIN_PASSWORD_LENGTH = 12;

function parseArgs(argv: string[]): Record<string, string> {
  const args: Record<string, string> = {};
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (!token?.startsWith("--")) continue;
    const key = token.slice(2);
    const next = argv[i + 1];
    if (next && !next.startsWith("--")) {
      args[key] = next;
      i += 1;
    } else {
      args[key] = "true";
    }
  }
  return args;
}

function prompt(question: string, { silent = false } = {}): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
    terminal: true,
  });
  return new Promise((resolve) => {
    if (silent) {
      // Suppress echo so the password is not written to terminal scrollback.
      const onData = (char: string) => {
        if (["\n", "\r", "\u0004"].includes(char)) {
          process.stdin.removeListener("data", onData);
        } else {
          readline.clearLine(process.stdout, 0);
          readline.cursorTo(process.stdout, 0);
          process.stdout.write(question);
        }
      };
      process.stdin.on("data", onData);
    }
    rl.question(question, (answer) => {
      rl.close();
      if (silent) process.stdout.write("\n");
      resolve(answer.trim());
    });
  });
}

async function main() {
  const args = parseArgs(process.argv.slice(2));

  const email = (args.email ?? (await prompt("Email: "))).toLowerCase().trim();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error(`"${email}" is not a valid email address`);
  }

  const name = args.name ?? (await prompt("Name: "));
  if (name.length < 1 || name.length > 120) {
    throw new Error("Name must be between 1 and 120 characters");
  }

  let password = args.password ?? "";
  if (!password) {
    // Loop rather than one-shot so a typo doesn't force a re-run.
    for (;;) {
      const entered = await prompt("Password: ", { silent: true });
      const confirm = await prompt("Confirm password: ", { silent: true });
      if (entered !== confirm) {
        console.error("Passwords do not match. Try again.\n");
        continue;
      }
      if (entered.length < MIN_PASSWORD_LENGTH) {
        console.error(
          `Password must be at least ${MIN_PASSWORD_LENGTH} characters.\n`,
        );
        continue;
      }
      password = entered;
      break;
    }
  }

  if (password.length < MIN_PASSWORD_LENGTH) {
    throw new Error(
      `Password must be at least ${MIN_PASSWORD_LENGTH} characters`,
    );
  }

  const existing = await prisma.adminUser.findUnique({
    where: { email },
    select: { id: true, name: true },
  });

  const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);

  if (existing) {
    const admin = await prisma.adminUser.update({
      where: { email },
      data: { passwordHash, name },
      select: { id: true, email: true, name: true, createdAt: true },
    });
    console.log(
      `\n  Password reset for existing admin ${admin.email} (${admin.name}).`,
    );
    console.log(`  id: ${admin.id}`);
    return;
  }

  const admin = await prisma.adminUser.create({
    data: { email, name, passwordHash },
    select: { id: true, email: true, name: true, createdAt: true },
  });

  console.log(`\n  Admin account created.`);
  console.log(`  id:    ${admin.id}`);
  console.log(`  email: ${admin.email}`);
  console.log(`  name:  ${admin.name}`);
  console.log(
    `\n  Sign in at the admin panel with this email. There is no admin signup.`,
  );
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(`\n  Failed: ${(error as Error).message}\n`);
    await prisma.$disconnect();
    process.exit(1);
  });