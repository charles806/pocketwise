import type { Request, Response } from "express";
import { sendSuccess } from "../utils/response.js";
import { adminWaitlistService } from "../services/admin-waitlist.service.js";
import { writeAudit } from "../services/admin-audit.service.js";
import { sendAdminError } from "../utils/admin-error.js";

export const listWaitlist = async (req: Request, res: Response) => {
  try {
    const result = await adminWaitlistService.list(req.query as any);

    // As with the users list, only the first page is recorded so that paging
    // through results does not flood the audit trail.
    if (result.pagination.page === 1) {
      await writeAudit({
        adminUserId: req.adminUser?.id!,
        action: "viewed_waitlist",
        metadata: {
          filters: {
            q: (req.query as any).q ?? null,
            isEligibleForBonus: (req.query as any).isEligibleForBonus ?? null,
          },
          resultCount: result.pagination.totalCount,
          viewedAt: new Date().toISOString(),
        },
      });
    }

    sendSuccess(res, "Waitlist fetched", result);
  } catch (error) {
    sendAdminError(res, error, "Failed to fetch waitlist");
  }
};

export const exportWaitlist = async (req: Request, res: Response) => {
  try {
    const { q, isEligibleForBonus } = req.query as any;
    const csv = await adminWaitlistService.exportCsv(
      q,
      isEligibleForBonus,
    );

    // Every export is audited, not just page 1 — it hands a full copy of the
    // waitlist to whoever asked for it.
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
    sendAdminError(res, error, "Failed to export waitlist");
  }
};
