import { Router } from "express";
import { requireAnalyticsAuth } from "../middleware/analytics-auth.middleware.js";
import { listAnalyticsMetrics } from "../controller/analytics.controller.js";

const router = Router();

router.get("/metrics", requireAnalyticsAuth, listAnalyticsMetrics);

export default router;