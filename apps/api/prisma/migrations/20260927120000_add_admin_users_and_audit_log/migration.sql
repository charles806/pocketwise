-- CreateTable
-- Admin accounts for the standalone admin panel (apps/admin), replacing the
-- single shared ADMIN_SECRET that used to gate the freeze/unfreeze/metadata
-- and waitlist-export endpoints.
--
-- Deliberately a SEPARATE table from `users`: admin tokens are signed with
-- ADMIN_JWT_SECRET (distinct from JWT_ACCESS_SECRET / JWT_REFRESH_SECRET), so
-- the two auth systems cannot be used interchangeably. There is no public
-- signup — rows are created only by prisma/create-admin.ts.
--
-- No role/permission column: the team is 3 people, so a single implicit role
-- is the honest model. Adding tiers later is a migration, not a rewrite.
CREATE TABLE "admin_users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_login_at" TIMESTAMP(3),

    CONSTRAINT "admin_users_pkey" PRIMARY KEY ("id")
);

-- CreateTable
-- Append-only trail of sensitive admin actions (freeze/unfreeze, account
-- metadata edits, KYC detail views, waitlist exports). Every row answers
-- "which admin did what, to whom, when" without correlating logs across
-- systems — this panel freezes real customer accounts, so the trail is a
-- hard requirement rather than a nice-to-have.
--
-- `action` is a free-text string (e.g. "froze_account", "viewed_kyc") rather
-- than an enum: actions get added as the panel grows, and a new enum value
-- would otherwise mean a migration + deploy before a log line can be written.
CREATE TABLE "admin_audit_logs" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "admin_user_id" UUID NOT NULL,
    "action" TEXT NOT NULL,
    "target_id" TEXT,
    "metadata" JSONB,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "admin_audit_logs_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "admin_users_email_key" ON "admin_users"("email");

-- CreateIndex
CREATE INDEX "admin_audit_logs_admin_user_id_idx" ON "admin_audit_logs"("admin_user_id");

-- CreateIndex
-- The user-detail view lists an admin's actions against one customer.
CREATE INDEX "admin_audit_logs_target_id_idx" ON "admin_audit_logs"("target_id");

-- CreateIndex
-- Supports filtering the trail by action within a time window.
CREATE INDEX "admin_audit_logs_action_created_at_idx" ON "admin_audit_logs"("action", "created_at");

-- AddForeignKey
-- CASCADE (not RESTRICT): removing an admin must not leave orphan audit rows
-- pointing at a nonexistent actor, since an unattributable row is worse than
-- a deleted one. Deactivating by deletion is deliberately a loud operation.
ALTER TABLE "admin_audit_logs" ADD CONSTRAINT "admin_audit_logs_admin_user_id_fkey" FOREIGN KEY ("admin_user_id") REFERENCES "admin_users"("id") ON DELETE CASCADE ON UPDATE CASCADE;
