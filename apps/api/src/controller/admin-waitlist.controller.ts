import type { Request, Response } from "express";
import { sendSuccess, sendError } from "../utils/response.js";
import { adminWaitlistService } from "../services/admin-waitlist.service.js";
import { writeAudit } from "../services/admin-audit.service.js";

export const listWaitlist = async (req: Request, res: Response) => {
  try {
    const result = await adminWaitlistService.list(req.query as any);
    sendSuccess(res, "Waitlist fetched", result);
  } catch (error) {
    const status = (error as any)?.statusCode || 500;
    sendError(
      res,
      (error as Error).message || "Failed to fetch waitlist",
      status,
    );
  }
};

export const exportWaitlist = async (req: Request, res: Response) => {
  try {
    const { q, isEligibleForBonus } = req.query as any;
    const csv = await adminWaitlistService.exportCsv(
      q,
      isEligibleForBonus,
    );

    await writeAudit({
      adminUserId: req.adminUser?.id!,
      action: "exported_waitlist",
      metadata: {
        filters: { q: q ?? null, isEligibleForBonus: isEligibleForBonus ?? null },
        exportedAt: new Date().toISOString(),
      },
    });

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="waitlist_${new Date().toISOString().slice(0, 10)}.csv"`,
    );
    res.send(csv);
  } catch (error) {
    const status = (error as any)?.statusCode || 500;
    sendError(
      res,
      (error as Error).message || "Failed to export waitlist",
      status,
    );
  }
};
