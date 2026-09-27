import { Router } from "express";
import { requireAdminAuth } from "../middleware/admin-auth.middleware.js";
import { validate } from "../middleware/validate.middleware.js";
import {
  freezeAccountSchema,
  unfreezeAccountSchema,
  updateAccountMetadataSchema,
} from "../validators/admin-account.validator.js";
import {
  freezeAccount,
  unfreezeAccount,
  updateAccountMetadata,
} from "../controller/admin-account.controller.js";

const adminAccountRouter = Router();

adminAccountRouter.post(
  "/:accountId/freeze",
  requireAdminAuth,
  validate(freezeAccountSchema),
  freezeAccount,
);

adminAccountRouter.post(
  "/unfreeze",
  requireAdminAuth,
  validate(unfreezeAccountSchema),
  unfreezeAccount,
);

adminAccountRouter.patch(
  "/:accountId",
  requireAdminAuth,
  validate(updateAccountMetadataSchema),
  updateAccountMetadata,
);

export default adminAccountRouter;
