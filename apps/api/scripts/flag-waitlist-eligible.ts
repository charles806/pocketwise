import "dotenv/config";
import prisma from "../src/lib/prisma.js";

// ─────────────────────────────────────────────────────────────────────────────
// One-time "first 100" waitlist eligibility lock-in.
//
// Flags the EARLIEST `BONUS_LIMIT` (default 100) waitlist rows by signup order
// (`createdAt ASC`, ties broken by `id ASC` for determinism) as
// `isEligibleForBonus`. Run it once, when the business closes the waitlist.
//
// WHY A PRECOMPUTED FLAG INSTEAD OF A LIVE COUNT?
//   A live "how many rows were created before mine" query at claim time would
//   be evaluated AFTER the waitlist is already public, so the number is
//   shifting and ambiguous. Two emails inserted within the same clock tick
//   have equal-ish timestamps; a later re-insert (deleted + re-added) or a
//   DB-restore would silently re-rank rows. A flag frozen once here is an
//   exact, immutable snapshot of "first 100," taken at a single point where
//   the business decision is unambiguous. Claim-time eligibility is then just
//   `WHERE is_eligible_for_bonus = true` — no counting, no ordering, no
//   clock-skew sensitivity.
//
// USAGE
//   BONUS_LIMIT=100 \
//   WAITLIST_BONUS_EMAIL=test@example.com npx tsx scripts/flag-waitlist-eligible.ts
//
//   WAITLIST_BONUS_EMAIL: (optional, test-only) also force-flag ONE specific
//   email even if it is outside the earliest-N cutoff. Used by the sandbox E2E
//   test to make an arbitrary test address eligible. Production should NOT set
//   this.
//
// IDEMPOTENT: only flips rows that are not already flagged, always choosing the
// earliest-remaining ones, so a crash mid-run (or a re-run to top up) can never
// over-flag or under-flag the cohort.
// ─────────────────────────────────────────────────────────────────────────────

const BONUS_LIMIT = Number(process.env.BONUS_LIMIT ?? 100);
if (!Number.isInteger(BONUS_LIMIT) || BONUS_LIMIT < 1) {
  throw new Error("BONUS_LIMIT must be a positive integer");
}

async function main(): Promise<void> {
  // How many slots are already taken (previous partial run)? We only flag the
  // difference so the combined cohort is exactly the earliest `BONUS_LIMIT`
  // rows — running the script again simply tops it up, never reorders it.
  const alreadyFlagged = await prisma.waitlist.count({
    where: { isEligibleForBonus: true },
  });

  const remainingSlots = Math.max(0, BONUS_LIMIT - alreadyFlagged);
  if (remainingSlots === 0) {
    console.log(`[flag-waitlist] No slots remaining — already flagged ${alreadyFlagged}.`);
  } else {
    const rows = await prisma.waitlist.findMany({
      where: { isEligibleForBonus: false },
      orderBy: [{ createdAt: "asc" }, { id: "asc" }],
      take: remainingSlots,
      select: { id: true, email: true, createdAt: true },
    });

    if (rows.length > 0) {
      // One atomic UPDATE instead of an interactive transaction: this is a
      // one-time admin lock-in that needs no multi-statement semantics, and a
      // single statement survives the Neon pooled connection that interactive
      // transactions do not (P2028 "Transaction not found").
      await prisma.waitlist.updateMany({
        where: { id: { in: rows.map((row) => row.id) } },
        data: { isEligibleForBonus: true },
      });
      console.log(
        `[flag-waitlist] Flagged ${rows.length}/${remainingSlots} earliest rows as eligible (earliest: ${rows[0]?.email}, latest: ${rows[rows.length - 1]?.email}).`,
      );
    } else {
      console.log("[flag-waitlist] No un-flagged rows to flag.");
    }
  }

  // Test-only escape hatch: force-flag a specific email regardless of rank so
  // the sandbox E2E can exercise the full bonus flow on a scratch account.
  const testEmail = process.env.WAITLIST_BONUS_EMAIL?.trim().toLowerCase();
  if (testEmail) {
    const match = await prisma.waitlist.findUnique({ where: { email: testEmail } });
    if (!match) {
      console.warn(`[flag-waitlist] WAITLIST_BONUS_EMAIL not found on the waitlist: ${testEmail}`);
    } else if (match.isEligibleForBonus) {
      console.log(`[flag-waitlist] ${testEmail} already eligible.`);
    } else {
      await prisma.waitlist.update({
        where: { id: match.id },
        data: { isEligibleForBonus: true },
      });
      console.log(`[flag-waitlist] TEST: force-flagged ${testEmail} eligible.`);
    }
  }

  const total = await prisma.waitlist.count({ where: { isEligibleForBonus: true } });
  console.log(`[flag-waitlist] Cohort size is now ${total}.`);
}

main()
  .catch((error) => {
    console.error("[flag-waitlist] Failed:", error);
    process.exit(1);
  });