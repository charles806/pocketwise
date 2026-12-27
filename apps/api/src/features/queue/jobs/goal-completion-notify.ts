import type { Request, Response } from "express";
import { notificationService } from "../../notifications/notification.service.js";
import { sendError, sendSuccess } from "../../../utils/response.js";
import { logger } from "../../../utils/logger.js";
import { failureCallbackUrl, jobBaseUrl } from "../queue-utils.js";
import { qstashClient } from "../qstash.js";

const NOTIFY_PATH = "/api/internal/jobs/goal-completion-notify/run";

interface GoalCompletionNotificationPayload {
  goalId: string;
  userId: string;
  goalTitle: string;
  amount: number;
}

/**
 * Enqueues the goal-completed notification as its own short-lived QStash job
 * so the completion transaction never waits on (or is kept alive by) SMTP.
 * One QStash retry only; the SMTP client owns the transient-error retries.
 */
export async function publishGoalCompletionNotification(
  payload: GoalCompletionNotificationPayload,
): Promise<void> {
  await qstashClient.publishJSON({
    url: `${jobBaseUrl()}${NOTIFY_PATH}`,
    body: payload,
    deduplicationId: `goal-completion-notify-${payload.goalId}`,
    retries: 1,
    callback: failureCallbackUrl(),
  });
}

/**
 * Handler — sends the goal-completed notification (in-app + email). Returns
 * 500 when the email did not go out so QStash retries once.
 */
export async function runGoalCompletionNotify(
  req: Request,
  res: Response,
): Promise<void> {
  try {
    const body = Buffer.isBuffer(req.body) ? JSON.parse(req.body.toString()) : req.body;
    const { goalId, userId, goalTitle, amount } = body as {
      goalId?: string;
      userId?: string;
      goalTitle?: string;
      amount?: number;
    };
    if (!goalId || !userId || !goalTitle || typeof amount !== "number") {
      sendError(res, "goalId, userId, goalTitle and amount are required", 400);
      return;
    }

    const result = await notificationService.notifyGoalCompleted(
      userId,
      goalTitle,
      amount,
    );

    if (result === undefined) {
      sendSuccess(res, "Goal completion notification skipped", { goalId }, 200);
      return;
    }

    if (!result.emailSent) {
      logger.error("Goal completion notification email failed", undefined, {
        jobName: "goal-completion-notify",
        operation: "send_email",
      });
      sendError(res, "Failed to send goal completion notification", 500);
      return;
    }

    sendSuccess(res, "Goal completion notification sent", { goalId }, 200);
  } catch (error) {
    logger.error("Goal completion notification job failed", error, {
      jobName: "goal-completion-notify",
      operation: "run",
    });
    sendError(res, "Failed to send goal completion notification", 500, error);
  }
}
