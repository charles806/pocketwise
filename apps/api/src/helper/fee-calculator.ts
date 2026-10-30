type Tier = { upToKobo: number; bps: number } // bps = basis points (100 = 1%)

const TIERS: Tier[] = [
  { upToKobo: 10_000_00, bps: 0 },
  { upToKobo: 50_000_00, bps: 100 },
  { upToKobo: 200_000_00, bps: 75 },
  { upToKobo: Infinity, bps: 50 },
]

export function feeCalculator(amountKobo: number): number {
  if (!Number.isSafeInteger(amountKobo) || amountKobo < 0) {
    throw new Error("Amount must be a non-negative integer in kobo")
  }

  let fee = 0
  let lower = 0

  for (const { upToKobo, bps } of TIERS) {
    if (amountKobo <= lower) break
    const slice = Math.min(amountKobo, upToKobo) - lower
    fee += (slice * bps) / 10_000
    lower = upToKobo
  }

  return Math.round(fee) // result in kobo
}