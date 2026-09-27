import { Router } from "express";
import { requireAdminAuth } from "../middleware/admin-auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { rateLimit } from "../middleware/rate-limit.middleware.js";
import {
  adminUsersQuerySchema,
  adminTransactionsQuerySchema,
  adminRevenueQuerySchema,
  adminKycQuerySchema,
  adminWaitlistQuerySchema,
} from "../validators/admin-query.validator.js";
import { listUsers, getUserDetail } from "../controller/admin-users.controller.js";
import { listTransactions } from "../controller/admin-transactions.controller.js";
import { getRevenueSummary } from "../controller/admin-revenue.controller.js";
import { listKyc } from "../controller/admin-kyc.controller.js";
import { listWaitlist, exportWaitlist } from "../controller/admin-waitlist.controller.js";

const adminRouter = Router();

// All routes require a valid admin access token
adminRouter.use(requireAdminAuth);

const adminRateLimit = rateLimit({ windowMs: 60_000, max: 60, keyBy: "admin" });

// ── Users ──────────────────────────────────────────────────────────────────
adminRouter.get(
  "/users",
  adminRateLimit,
  validate(adminUsersQuerySchema),
  listUsers,
);
adminRouter.get(
  "/users/:id",
  adminRateLimit,
  getUserDetail,
);

// ── Transactions ───────────────────────────────────────────────────────────
adminRouter.get(
  "/transactions",
  adminRateLimit,
  validate(adminTransactionsQuerySchema),
  listTransactions,
);

// ── Revenue ────────────────────────────────────────────────────────────────
adminRouter.get(
  "/revenue/summary",
  adminRateLimit,
  validate(adminRevenueQuerySchema),
  getRevenueSummary,
);

// ── KYC ────────────────────────────────────────────────────────────────────
adminRouter.get(
  "/kyc",
  adminRateLimit,
  validate(adminKycQuerySchema),
  listKyc,
);

// ── Waitlist ───────────────────────────────────────────────────────────────
adminRouter.get(
  "/waitlist",
  adminRateLimit,
  validate(adminWaitlistQuerySchema),
  listWaitlist,
);
adminRouter.get(
  "/waitlist/export",
  adminRateLimit,
  exportWaitlist,
);

export default adminRouter;
