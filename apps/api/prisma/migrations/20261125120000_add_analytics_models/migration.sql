CREATE TABLE "analytics_users" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "email" TEXT NOT NULL,
    "password_hash" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "last_login_at" TIMESTAMP(3),
    CONSTRAINT "analytics_users_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "analytics_users_email_key"
ON "analytics_users"("email");

CREATE TABLE "daily_metrics_snapshots" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "date" DATE NOT NULL,
    "new_signups" INTEGER NOT NULL DEFAULT 0,
    "successful_transaction_count" INTEGER NOT NULL DEFAULT 0,
    "successful_transaction_volume" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "total_users" INTEGER NOT NULL DEFAULT 0,
    "waitlist_size" INTEGER NOT NULL DEFAULT 0,
    "onboarding_complete_users" INTEGER NOT NULL DEFAULT 0,
    "onboarding_incomplete_users" INTEGER NOT NULL DEFAULT 0,
    "kyc_tier_0_users" INTEGER NOT NULL DEFAULT 0,
    "kyc_tier_1_users" INTEGER NOT NULL DEFAULT 0,
    "kyc_tier_2_users" INTEGER NOT NULL DEFAULT 0,
    "kyc_tier_3_users" INTEGER NOT NULL DEFAULT 0,
    "kyc_completed_users" INTEGER NOT NULL DEFAULT 0,
    "enhanced_kyc_users" INTEGER NOT NULL DEFAULT 0,
    "active_goals" INTEGER NOT NULL DEFAULT 0,
    "paused_goals" INTEGER NOT NULL DEFAULT 0,
    "completed_goals" INTEGER NOT NULL DEFAULT 0,
    "stalled_goals_30d" INTEGER,
    "fee_revenue" DECIMAL(18,2),
    "total_spend_balance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "total_savings_balance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "total_emergency_balance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "total_flex_balance" DECIMAL(18,2) NOT NULL DEFAULT 0,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "daily_metrics_snapshots_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "daily_metrics_snapshots_date_key"
ON "daily_metrics_snapshots"("date");
