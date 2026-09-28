import type { Response } from "express";
import { sendError } from "./response.js";
import { getErrorMessage } from "./errors.js";

/**
 * Shared error responder for the admin controllers.
 *
 * These controllers must not return a raw `error.message` to the client. A
 * failed Prisma or BaaS call carries the query text, table layout and often
 * column names, which is free reconnaissance for anyone who can reach the
 * panel. This applies the same policy as `errorMiddleware`:
 *
 *   - a 4xx message was authored deliberately (e.g. "Account is already
 *     frozen") and is safe to echo, so it reaches the operator;
 *   - anything else collapses to a generic 500 and the detail goes to the
 *     server log only.
 *
 * The second branch matters here more than in the user-facing app: the admin
 * panel is reachable by fewer people, so an error body is likelier to be read
 * by someone who would rather not advertise internals.
 */
export function sendAdminError(
  res: Response,
  error: unknown,
  fallback: string,
): void {
  const status = (error as { statusCode?: number })?.statusCode || 500;
  const message = getErrorMessage(error, fallback);
  sendError(res, message, status);
}
