import type { Request, Response } from "express";
import { sendSuccess } from "../utils/response.js";
import { adminUsersService } from "../services/admin-users.service.js";
import { writeAudit } from "../services/admin-audit.service.js";
import { sendAdminError } from "../utils/admin-error.js";

export const listUsers = async (req: Request, res: Response) => {
  try {
    const result = await adminUsersService.list(req.query as any);

    // List views are audited, but only the first page: paging through results
    // would otherwise write a row per click and bury the real actions.
    // Filter changes always reset the client to page 1, so a changed search is
    // still captured.
    if (result.pagination.page === 1) {
      await writeAudit({
        adminUserId: req.adminUser?.id!,
        action: "viewed_users",
        metadata: {
          filters: {
            q: (req.query as any).q ?? null,
            kycTier: (req.query as any).kycTier ?? null,
            isFrozen: (req.query as any).isFrozen ?? null,
          },
          resultCount: result.pagination.totalCount,
          viewedAt: new Date().toISOString(),
        },
      });
    }

    sendSuccess(res, "Users fetched", result);
  } catch (error) {
    sendAdminError(res, error, "Failed to fetch users");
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
    sendAdminError(res, error, "Failed to fetch user detail");
  }
};
