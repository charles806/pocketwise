import type { Request, Response } from "express";
import { sendSuccess } from "../utils/response.js";
import { adminTransactionsService } from "../services/admin-transactions.service.js";
import { writeAudit } from "../services/admin-audit.service.js";
import { sendAdminError } from "../utils/admin-error.js";

export const listTransactions = async (req: Request, res: Response) => {
  try {
    const result = await adminTransactionsService.list(req.query as any);

    // First page only: paging through results would otherwise write a row per
    // click. Filter changes reset the client to page 1, so they are captured.
    if (result.pagination.page === 1) {
      await writeAudit({
        adminUserId: req.adminUser?.id!,
        action: "viewed_transactions",
        targetId: (req.query as any).userId ?? null,
        metadata: {
          filters: {
            q: (req.query as any).q ?? null,
            type: (req.query as any).type ?? null,
            status: (req.query as any).status ?? null,
            from: (req.query as any).from ?? null,
            to: (req.query as any).to ?? null,
          },
          resultCount: result.pagination.totalCount,
          viewedAt: new Date().toISOString(),
        },
      });
    }

    sendSuccess(res, "Transactions fetched", result);
  } catch (error) {
    sendAdminError(res, error, "Failed to fetch transactions");
  }
};
