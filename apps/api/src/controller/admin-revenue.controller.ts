import type { Request, Response } from "express";
import { sendSuccess, sendError } from "../utils/response.js";
import { adminRevenueService } from "../services/admin-revenue.service.js";
import { writeAudit } from "../services/admin-audit.service.js";

export const getRevenueSummary = async (req: Request, res: Response) => {
  try {
    const result = await adminRevenueService.summary(req.query as any);

    await writeAudit({
      adminUserId: req.adminUser?.id!,
      action: "viewed_revenue",
      metadata: {
        groupBy: (req.query as any).groupBy ?? "day",
        viewedAt: new Date().toISOString(),
      },
    });

    sendSuccess(res, "Revenue summary fetched", result);
  } catch (error) {
    const status = (error as any)?.statusCode || 500;
    sendError(
      res,
      (error as Error).message || "Failed to fetch revenue summary",
      status,
    );
  }
};
