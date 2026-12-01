
import { Router } from "express";

import {
    analyticsLogin,
    analyticsRefresh,
    analyticsLogout,
    analyticsMe,
} from "../controller/analytics-auth.controller";

import { requireAnalyticsAuth } from "../middleware/analytics-auth.middleware.js";

import {
    analyticsLoginSchema,
    analyticsRefreshSchema,
    analyticsLogoutSchema,
} from "../validators/analytics-auth.validator.js";

import { validate } from "../middleware/validate.middleware.js";

import { rateLimit } from "../middleware/rate-limit.middleware.js";

const analyticsLoginLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 5,
    keyBy: "ip",
    message: "Too many login attempts. Please try again later.",
});

const router = Router();

router.post(
    "/login",
    analyticsLoginLimiter,
    validate(analyticsLoginSchema),
    analyticsLogin
);

router.post(
    "/refresh",
    validate(analyticsRefreshSchema),
    analyticsRefresh
);

router.post(
    "/logout",
    validate(analyticsLogoutSchema),
    analyticsLogout
);

router.get(
    "/me",
    requireAnalyticsAuth,
    analyticsMe
);

export default router;
