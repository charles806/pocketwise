import type { Request, Response } from "express";
import { sendError, sendSuccess } from "../utils/response.js";
import {
  freezeDepositAccount,
  unfreezeDepositAccount,
  updateDepositAccountMetadata,
} from "../lib/baas.js";
import prisma from "../lib/prisma.js";
import { writeAudit } from "../services/admin-audit.service.js";
import { sendAdminError } from "../utils/admin-error.js";

export const freezeAccount = async (
  req: Request<{ userId: string }>,
  res: Response,
) => {
  try {
    const userId = req.params.userId as string;
    const { freezeReason, freezeDescription } = req.body;
    const adminUserId = req.adminUser?.id!;

    // Resolve the provider account id server-side so the admin panel only ever
    // deals in internal user UUIDs.
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, isFrozen: true, baasAccountId: true, email: true },
    });

    if (!user) {
      return sendError(res, "User not found", 404);
    }

    if (user.isFrozen) {
      return sendError(res, "Account is already frozen", 400);
    }

    if (!user.baasAccountId) {
      // Without a provider account there is nothing to freeze at the BaaS. Say
      // so explicitly instead of failing later with an opaque provider error.
      return sendError(
        res,
        "This user has no linked provider account, so there is nothing to freeze",
        400,
      );
    }

    const anchorResponse = await freezeDepositAccount(user.baasAccountId, {
      freezeReason,
      freezeDescription,
    });

    // Only mirror the freeze locally once the provider has confirmed it —
    // otherwise our database would claim a freeze that never happened.
    await prisma.user.update({
      where: { id: user.id },
      data: { isFrozen: true },
    });

    // Audit strictly after the provider call and the local write both
    // succeeded: an audit row must never exist for an action that failed.
    await writeAudit({
      adminUserId,
      action: "froze_account",
      targetId: user.id,
      metadata: {
        reason: freezeReason,
        description: freezeDescription,
        anchorAccountId: user.baasAccountId,
        frozenAt: new Date().toISOString(),
      },
    });

    return sendSuccess(res, "Account frozen successfully", anchorResponse);
  } catch (error) {
    return sendAdminError(res, error, "Failed to freeze account");
  }
};

export const unfreezeAccount = async (
  req: Request<{ userId: string }>,
  res: Response,
) => {
  try {
    const userId = req.params.userId as string;
    const { unfreezeReason } = req.body;
    const adminUserId = req.adminUser?.id!;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, isFrozen: true, baasAccountId: true, email: true },
    });

    if (!user) {
      return sendError(res, "User not found", 404);
    }

    if (!user.isFrozen) {
      return sendError(res, "Account is not frozen", 400);
    }

    if (!user.baasAccountId) {
      return sendError(
        res,
        "This user has no linked provider account",
        400,
      );
    }

    const anchorResponse = await unfreezeDepositAccount(user.baasAccountId);

    await prisma.user.update({
      where: { id: user.id },
      data: { isFrozen: false },
    });

    await writeAudit({
      adminUserId,
      action: "unfroze_account",
      targetId: user.id,
      metadata: {
        reason: unfreezeReason ?? null,
        anchorAccountId: user.baasAccountId,
        unfrozenAt: new Date().toISOString(),
      },
    });

    return sendSuccess(res, "Account unfrozen successfully", anchorResponse);
  } catch (error) {
    return sendAdminError(res, error, "Failed to unfreeze account");
  }
};

export const updateAccountMetadata = async (
  req: Request<{ userId: string }>,
  res: Response,
) => {
  try {
    const userId = req.params.userId as string;
    const { metadata } = req.body;
    const adminUserId = req.adminUser?.id!;

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, baasAccountId: true },
    });

    if (!user) {
      return sendError(res, "User not found", 404);
    }

    if (!user.baasAccountId) {
      return sendError(
        res,
        "This user has no linked provider account",
        400,
      );
    }

    const anchorResponse = await updateDepositAccountMetadata(
      user.baasAccountId,
      metadata,
    );

    await writeAudit({
      adminUserId,
      action: "updated_account_metadata",
      targetId: user.id,
      metadata: {
        anchorAccountId: user.baasAccountId,
        fieldsUpdated: Object.keys(metadata),
        updatedAt: new Date().toISOString(),
      },
    });

    return sendSuccess(
      res,
      "Account metadata updated successfully",
      anchorResponse,
    );
  } catch (error) {
    return sendAdminError(res, error, "Failed to update account metadata");
  }
};
