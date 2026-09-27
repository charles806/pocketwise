import type { Request, Response } from "express";
import { sendSuccess, sendError } from "../utils/response.js";
import { adminTransactionsService } from "../services/admin-transactions.service.js";
import { writeAudit } from "../services/admin-audit.service.js";

export const listTransactions = async (req: Request, res: Response) => {
  try {
    const result = await adminTransactionsService.list(req.query as any);

    await writeAudit({
      adminUserId: req.adminUser?.id!,
      action: "viewed_transactions",
      targetId: (req.query as any).userId ?? null,
      metadata: {
        filters: {
          type: (req.query as any).type ?? null,
          status: (req.query as any).status ?? null,
          from: (req.query as any).from ?? null,
          to: (req.query as any).to ?? null,
        },
        viewedAt: new Date().toISOString(),
      },
    });

    sendSuccess(res, "Transactions fetched", result);
  } catch (error) {
    const status = (error as any)?.statusCode || 500;
    sendError(
      res,
      (error as Error).message || "Failed to fetch transactions",
      status,
    );
  }
};
