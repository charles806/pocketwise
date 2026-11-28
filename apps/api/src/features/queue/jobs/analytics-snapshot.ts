
import type { Request, Response } from "express";
import analyticsService from "../../../services/analytics.service.js";
import { Client } from "@upstash/qstash";
import {
    failureCallbackUrl,
    handleDispatchError,
    jobBaseUrl,
} from "../queue-utils.js";
import { sendError } from "../../../utils/response.js";

const qstash = new Client({
    token: process.env.QSTASH_TOKEN!,
});

function getYesterdayInLagos(now: Date = new Date()): string {
    const todayInLagos = new Intl.DateTimeFormat("en-CA", {
        timeZone: "Africa/Lagos",
        year: "numeric",
        month: "2-digit",
        day: "2-digit",
    }).format(now);

    const [year, month, day] = todayInLagos.split("-").map(Number);

    const date = new Date(Date.UTC(year!, month! - 1, day!));
    date.setUTCDate(date.getUTCDate() - 1);

    return date.toISOString().slice(0, 10);
}

function parseCalendarDate(dateStr: string): Date | null {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return null;
    }

    const [year, month, day] = dateStr.split("-").map(Number);

    if (year === undefined || month === undefined || day === undefined) {
        return null;
    }

    const date = new Date(Date.UTC(year, month - 1, day));

    const isValid =
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day;

    return isValid ? date : null;
}

const RUN_PATH = "/api/internal/jobs/analytics-snapshot/run";

export async function dispatchAnalyticsSnapshot(
    _req: Request,
    res: Response
) {
    try {
        const reportingDate = getYesterdayInLagos();

        const result = await qstash.publishJSON({
            url: `${jobBaseUrl()}${RUN_PATH}`,
            body: {
                date: reportingDate,
            },
            deduplicationId: `analytics-snapshot-${reportingDate}`,
            retries: 3,
            callback: failureCallbackUrl(),
        });

        return res.status(200).json({
            success: true,
            messageId: result.messageId,
            reportingDate,
        });
    } catch (error) {
        console.error("Failed to dispatch analytics snapshot:", error);
        return handleDispatchError(
            res,
            error,
            "Failed to dispatch analytics snapshot"
        );
    }
}

export async function runAnalyticsSnapshot(
    req: Request,
    res: Response
) {
    try {
        const body = Buffer.isBuffer(req.body)
            ? JSON.parse(req.body.toString())
            : req.body;

        if (
            typeof body !== "object" ||
            body === null ||
            Array.isArray(body)
        ) {
            return res.status(400).json({
                message: "Invalid request body",
            });
        }

        const dateProperty = body.date;

        if (typeof dateProperty !== "string") {
            return res.status(400).json({
                message: "Invalid date. Expected YYYY-MM-DD format",
            });
        }

        const parsedDate = parseCalendarDate(dateProperty);

        if (!parsedDate) {
            return res.status(400).json({
                message: "Invalid date. Expected a real calendar date in YYYY-MM-DD format",
            });
        }

        const snapshot =
            await analyticsService.generateDailySnapshot(parsedDate);

        return res.status(200).json({
            success: true,
            message: "Analytics snapshot processed successfully",
            reportingDate: dateProperty,
            snapshot,
        });
    } catch (error) {
        console.error("Failed to process analytics snapshot:", error);

        return sendError(
            res,
            "Failed to process analytics snapshot",
            500,
            error
        );
    }
}
