import type { Request, Response } from "express";
import { sendSuccess } from "../utils/response.js";
import { adminKycService } from "../services/admin-kyc.service.js";
import { writeAudit } from "../services/admin-audit.service.js";
import { sendAdminError } from "../utils/admin-error.js";

export const listKyc = async (req: Request, res: Response) => {
  try {
    const result = await adminKycService.list(req.query as any);

    // First page only: paging through results would otherwise write a row per
    // click. Filter changes reset the client to page 1, so they are captured.
    if (result.pagination.page === 1) {
      await writeAudit({
        adminUserId: req.adminUser?.id!,
        action: "viewed_kyc_list",
        metadata: {
          filters: {
            q: (req.query as any).q ?? null,
            tier: (req.query as any).tier ?? null,
            status: (req.query as any).status ?? null,
          },
          resultCount: result.pagination.totalCount,
          viewedAt: new Date().toISOString(),
        },
      });
    }

    sendSuccess(res, "KYC data fetched", result);
  } catch (error) {
    sendAdminError(res, error, "Failed to fetch KYC data");
  }
};
