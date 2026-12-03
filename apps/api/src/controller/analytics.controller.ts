import { Request, Response } from "express";
import { sendSuccess, sendError } from "../utils/response";
import prisma from "../lib/prisma.js";
import { getErrorMessage } from "../utils/errors";

export const listAnalyticsMetrics = async (req: Request, res: Response) => {
  try {
    const from = req.query.from ? new Date(String(req.query.from)) : null;
    const to = req.query.to ? new Date(String(req.query.to)) : null;

    if (!from || !to || isNaN(from.getTime()) || isNaN(to.getTime())) {
      return sendError(res, "from and to query params (YYYY-MM-DD) required", 400);
    }

    const snapshots = await prisma.dailyMetricsSnapshot.findMany({
      where: { date: { gte: from, lte: to } },
      orderBy: { date: "asc" },
    });

    sendSuccess(res, "Metrics fetched", { snapshots });
  } catch (error) {
    const message = getErrorMessage(error, "Error fetching metrics");
    const status = (error as any)?.statusCode || 500;
    sendError(res, message, status);
  }
};