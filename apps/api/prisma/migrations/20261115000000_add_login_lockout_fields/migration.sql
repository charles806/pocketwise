-- Add login lockout fields to User model
ALTER TABLE "users" ADD COLUMN "failed_login_attempts" INTEGER NOT NULL DEFAULT 0;
ALTER TABLE "users" ADD COLUMN "login_locked_until" TIMESTAMP(3);