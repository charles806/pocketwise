import prisma from "../lib/prisma.js";
import type { InputJsonValue } from "@prisma/client/runtime/client.js";

interface AuditLogInput {
  adminUserId: string;
  action: string;
  targetId?: string | null;
  metadata?: Record<string, unknown> | null;
}

/**
 * Write a row to admin_audit_logs. This must never throw in a way that rolls
 * back the action it's logging — so callers should .catch() the promise
 * (the writeAudit wrapper below already does this internally).
 *
 * The one exception: if the DB write fails we log to console.error so the
 * failure is visible in observability tooling without masking the original
 * admin action (e.g. a successful Anchor freeze that still matters).
 */
export async function writeAudit({
  adminUserId,
  action,
  targetId,
  metadata,
}: AuditLogInput): Promise<void> {
  try {
    await prisma.adminAuditLog.create({
      data: {
        adminUserId,
        action,
        targetId: targetId ?? null,
        metadata: metadata as InputJsonValue ?? null,
      },
    });
  } catch (error) {
    console.error(
      `[AdminAuditLog] failed to write row action=${action} targetId=${targetId ?? "none"}:`,
      error,
    );
  }
}
