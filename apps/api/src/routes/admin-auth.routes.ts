import { Router } from "express";
import {
  adminLogin,
  adminRefresh,
  adminLogout,
  adminMe,
} from "../controller/admin-auth.controller.js";
import { requireAdminAuth } from "../middleware/admin-auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import { rateLimit } from "../middleware/rate-limit.middleware.js";
import {
  adminLoginSchema,
  adminRefreshSchema,
} from "../validators/admin-auth.validator.js";

const router = Router();

// POST /api/v1/admin/auth/login — email + password
// Rate-limited: same pattern as user login (5 per minute per IP,
// plus per-email key to prevent credential stuffing on one account)
router.post(
  "/login",
  rateLimit({
    windowMs: 60_000,
    max: 5,
    keyBy: "ip",
    keyFn: (req) => {
      const email = (req.body as { email?: string })?.email;
      return email
        ? `admin-login:${email.toLowerCase().trim()}`
        : undefined;
    },
  }),
  validate(adminLoginSchema),
  adminLogin,
);

// POST /api/v1/admin/auth/refresh — uses the token from httpOnly cookie
router.post(
  "/refresh",
  rateLimit({ windowMs: 60_000, max: 10, keyBy: "ip" }),
  adminRefresh,
);

// POST /api/v1/admin/auth/logout — blacklists the refresh token
router.post(
  "/logout",
  rateLimit({ windowMs: 60_000, max: 30, keyBy: "ip" }),
  adminLogout,
);

// GET /api/v1/admin/auth/me — return the authenticated admin's profile
router.get("/me", rateLimit({ windowMs: 60_000, max: 30, keyBy: "ip" }), requireAdminAuth, adminMe);

export default router;
