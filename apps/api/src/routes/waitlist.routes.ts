import { Router } from "express";
import {
  joinWaitList,
  getWaitlistCount,
  getAllWaitlist,
} from "../controller/waitlist.controller.js";
import { waitListSchema } from "../schemas/waitListSchema.js";
import { validate } from "../middleware/validate.middleware.js";
import { rateLimit } from "../middleware/rate-limit.middleware.js";
import { requireAdminAuth } from "../middleware/admin-auth.middleware.js";

const router = Router();

router.post(
  "/",
  rateLimit({ windowMs: 60_000, max: 10, keyBy: "ip" }),
  validate(waitListSchema),
  joinWaitList,
);
router.get("/count", getWaitlistCount);
router.get(
  "/all",
  rateLimit({ windowMs: 60_000, max: 10, keyBy: "ip" }),
  requireAdminAuth,
  getAllWaitlist,
);

export default router;
