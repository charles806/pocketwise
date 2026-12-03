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

const LAGOS_OFFSET_MS = 60 * 60 * 1000;
const toStoredDay = (date: Date) => {
  const shifted = new Date(date.getTime() + LAGOS_OFFSET_MS);
  shifted.setUTCHours(0, 0, 0, 0);
  return new Date(shifted.getTime() - LAGOS_OFFSET_MS);
};

const snapshots = await prisma.dailyMetricsSnapshot.findMany({
 where: { date: { gte: toStoredDay(from), lte: toStoredDay(to) } },
orderBy: { date: "asc" },
});

    sendSuccess(res, "Metrics fetched", { snapshots });
  } catch (error) {
    const message = getErrorMessage(error, "Error fetching metrics");
    const status = (error as any)?.statusCode || 500;
    sendError(res, message, status);
  }
};
