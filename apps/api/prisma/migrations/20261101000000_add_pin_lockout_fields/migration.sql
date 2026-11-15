-- Add PIN lockout fields to users table
ALTER TABLE "users" ADD COLUMN "pin_attempt_count" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "users" ADD COLUMN "pin_locked_until" TIMESTAMP(3);