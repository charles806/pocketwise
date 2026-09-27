import type { Request, Response } from "express";
import { sendSuccess, sendError } from "../utils/response.js";
import { adminKycService } from "../services/admin-kyc.service.js";
import { writeAudit } from "../services/admin-audit.service.js";

export const listKyc = async (req: Request, res: Response) => {
  try {
    const result = await adminKycService.list(req.query as any);

    await writeAudit({
      adminUserId: req.adminUser?.id!,
      action: "viewed_kyc_list",
      metadata: {
        filters: {
          tier: (req.query as any).tier ?? null,
          status: (req.query as any).status ?? null,
        },
        viewedAt: new Date().toISOString(),
      },
    });

    sendSuccess(res, "KYC data fetched", result);
  } catch (error) {
    const status = (error as any)?.statusCode || 500;
    sendError(
      res,
      (error as Error).message || "Failed to fetch KYC data",
      status,
    );
  }
};
