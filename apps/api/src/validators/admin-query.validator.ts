import { z } from "zod";

// ── Shared pagination defaults ─────────────────────────────────────────────
const MAX_PAGE_SIZE = 100;
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 25;

export const paginationSchema = z.object({
  page: z.coerce
    .number()
    .int()
    .min(1)
    .default(DEFAULT_PAGE),
  limit: z.coerce
    .number()
    .int()
    .min(1)
    .max(MAX_PAGE_SIZE)
    .default(DEFAULT_LIMIT),
});

export type PaginationInput = z.infer<typeof paginationSchema>;

// ── Users ──────────────────────────────────────────────────────────────────
export const adminUsersQuerySchema = paginationSchema.extend({
  q: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.string().min(1).max(200).optional(),
  ),
  kycTier: z.coerce.number().int().min(0).max(3).optional(),
  isFrozen: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === "true" ? true : v === "false" ? false : undefined)),
  createdFrom: z.coerce.date().optional(),
  createdTo: z.coerce.date().optional(),
});

export type AdminUsersQueryInput = z.infer<typeof adminUsersQuerySchema>;

// ── Transactions ───────────────────────────────────────────────────────────
export const adminTransactionsQuerySchema = paginationSchema.extend({
  userId: z.string().uuid().optional(),
  q: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.string().min(1).max(200).optional(),
  ),
  type: z
    .enum([
      "deposit",
      "withdrawal",
      "transfer",
      "split_credit",
      "fee",
      "referral_credit",
      "goal_completion",
      "internal_transfer",
      "promo_credit",
    ])
    .optional(),
  status: z.enum(["pending", "success", "failed"]).optional(),
  minAmount: z.coerce.number().min(0).optional(),
  maxAmount: z.coerce.number().min(0).optional(),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export type AdminTransactionsQueryInput = z.infer<typeof adminTransactionsQuerySchema>;

// ── Revenue ────────────────────────────────────────────────────────────────
export const adminRevenueQuerySchema = z.object({
  groupBy: z.enum(["day", "week", "month"]).default("day"),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export type AdminRevenueQueryInput = z.infer<typeof adminRevenueQuerySchema>;

// ── KYC ────────────────────────────────────────────────────────────────────
export const adminKycQuerySchema = paginationSchema.extend({
  tier: z.coerce.number().int().min(0).max(3).optional(),
  status: z.enum(["verified", "submitted", "not_started"]).optional(),
  q: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.string().min(1).max(200).optional(),
  ),
});

export type AdminKycQueryInput = z.infer<typeof adminKycQuerySchema>;

// ── Waitlist (admin list) ─────────────────────────────────────────────────
export const adminWaitlistQuerySchema = paginationSchema.extend({
  q: z.preprocess(
    (v) => (v === "" || v === undefined ? undefined : v),
    z.string().min(1).max(200).optional(),
  ),
  isEligibleForBonus: z
    .enum(["true", "false"])
    .optional()
    .transform((v) => (v === "true" ? true : v === "false" ? false : undefined)),
});

export type AdminWaitlistQueryInput = z.infer<typeof adminWaitlistQuerySchema>;
