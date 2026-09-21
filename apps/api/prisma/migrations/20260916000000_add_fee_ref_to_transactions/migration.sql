-- AlterTable
-- fee_ref: the Anchor CustomerFee id charged for this transfer. NULL until the
-- custom fee is charged — the anti-double-charge guard (an idempotent
-- UPDATE ... WHERE fee_ref IS NULL proves the fee was charged exactly once).
-- fee_settled_at: NULL until fee.completed confirms the fee settled into the
-- org's REVENUE account.
ALTER TABLE "transactions" ADD COLUMN "fee_ref" TEXT,
ADD COLUMN "fee_settled_at" TIMESTAMPTZ;