import { Router } from "express";
import { requireAdminAuth } from "../middleware/admin-auth.middleware.js";
import { validate, validateParams } from "../middleware/validate.middleware.js";
import { rateLimit } from "../middleware/rate-limit.middleware.js";
import {
  freezeAccountSchema,
  unfreezeAccountSchema,
  updateAccountMetadataSchema,
  userIdParamSchema,
} from "../validators/admin-account.validator.js";
import {
  freezeAccount,
  unfreezeAccount,
  updateAccountMetadata,
} from "../controller/admin-account.controller.js";

const adminAccountRouter = Router();

/**
 * All routes take the internal User UUID in the path. The controller maps that
 * to the provider's account id itself, so the admin panel never handles a
 * provider identifier and the two cannot get out of sync.
 *
 * These are the most destructive operations the panel exposes, so they get a
 * tighter rate limit than the read routes (60/min).
 */
const sensitiveRateLimit = rateLimit({
  windowMs: 60_000,
  max: 20,
  keyBy: "admin",
});

adminAccountRouter.post(
  "/:userId/freeze",
  requireAdminAuth,
  sensitiveRateLimit,
  validateParams(userIdParamSchema),
  validate(freezeAccountSchema),
  freezeAccount,
);

adminAccountRouter.post(
  "/:userId/unfreeze",
  requireAdminAuth,
  sensitiveRateLimit,
  validateParams(userIdParamSchema),
  validate(unfreezeAccountSchema),
  unfreezeAccount,
);

adminAccountRouter.patch(
  "/:userId",
  requireAdminAuth,
  sensitiveRateLimit,
  validateParams(userIdParamSchema),
  validate(updateAccountMetadataSchema),
  updateAccountMetadata,
);

export default adminAccountRouter;
