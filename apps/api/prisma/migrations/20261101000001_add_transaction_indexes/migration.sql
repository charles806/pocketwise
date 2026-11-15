-- Add indexes to transactions table for userId, status, and createdAt
CREATE INDEX "transactions_user_id_idx" ON "transactions" ("user_id");
CREATE INDEX "transactions_status_idx" ON "transactions" ("status");
CREATE INDEX "transactions_created_at_idx" ON "transactions" ("created_at");