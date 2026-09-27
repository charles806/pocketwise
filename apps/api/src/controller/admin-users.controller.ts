import type { Request, Response } from "express";
import { sendSuccess, sendError } from "../utils/response.js";
import { adminUsersService } from "../services/admin-users.service.js";
import { writeAudit } from "../services/admin-audit.service.js";

export const listUsers = async (req: Request, res: Response) => {
  try {
    const result = await adminUsersService.list(req.query as any);
    sendSuccess(res, "Users fetched", result);
  } catch (error) {
    const status = (error as any)?.statusCode || 500;
    sendError(res, (error as Error).message || "Failed to fetch users", status);
  }
};

export const getUserDetail = async (req: Request, res: Response) => {
  try {
    const id = req.params.id as string;
    const result = await adminUsersService.detail(id);

    await writeAudit({
      adminUserId: req.adminUser?.id!,
      action: "viewed_user_detail",
      targetId: id,
      metadata: { viewedAt: new Date().toISOString() },
    });

    sendSuccess(res, "User detail fetched", result);
  } catch (error) {
    const status = (error as any)?.statusCode || 500;
    sendError(res, (error as Error).message || "Failed to fetch user detail", status);
  }
};
