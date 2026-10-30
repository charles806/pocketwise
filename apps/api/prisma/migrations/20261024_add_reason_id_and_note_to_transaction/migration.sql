-- Add reason_id and note columns to transactions table
ALTER TABLE "transactions" ADD COLUMN "reason_id" TEXT;
ALTER TABLE "transactions" ADD COLUMN "note" TEXT;