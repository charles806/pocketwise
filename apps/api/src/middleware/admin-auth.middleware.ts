import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";
import { sendError } from "../utils/response.js";
import { safeRedis } from "../lib/redis.js";

const ADMIN_JWT_SECRET = process.env.ADMIN_JWT_SECRET;

if (!ADMIN_JWT_SECRET) {
  throw new Error(
    "ADMIN_JWT_SECRET is required but not set — the admin panel cannot start without it",
  );
}

type TokenTyp = "access" | "refresh";

interface AdminTokenPayload {
  id: string;
  email: string;
  name: string;
  typ: TokenTyp;
}

/**
 * Verify that the incoming request carries a valid admin access token.
 *
 * The `typ` claim is checked explicitly: a stolen 7-day refresh token must not
 * pass this middleware (the old user auth doesn't need this guard because
 * access and refresh are signed with *separate* secrets; here they share one
 * secret, so the `typ` field is the only thing keeping them apart).
 */
export const requireAdminAuth = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!ADMIN_JWT_SECRET) {
    return sendError(res, "Server configuration error", 500);
  }

  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return sendError(res, "Unauthorized: Missing or invalid token", 401);
  }

  const token = authHeader.split(" ")[1];
  if (!token) {
    return sendError(res, "Unauthorized: Token missing", 401);
  }

  let decoded: AdminTokenPayload;
  try {
    decoded = jwt.verify(token, ADMIN_JWT_SECRET, {
      algorithms: ["HS256"],
    }) as AdminTokenPayload;
  } catch {
    return sendError(res, "Unauthorized: Invalid or expired token", 401);
  }

  if (decoded.typ !== "access") {
    return sendError(
      res,
      "Unauthorized: Refresh token cannot be used for access",
      401,
    );
  }

  // Fail-open: Redis outage never blocks an otherwise valid access request
  const isBlacklisted = (await safeRedis.get(
    `admin:blacklist:${token}`,
  )) !== null;
  if (isBlacklisted) {
    return sendError(res, "Unauthorized: Token has been invalidated", 401);
  }

  req.adminUser = decoded;
  next();
};

/**
 * Verify that the incoming request carries a valid admin refresh token.
 * Used by POST /admin/auth/refresh to rotate tokens.
 */
export const requireAdminRefresh = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  if (!ADMIN_JWT_SECRET) {
    return sendError(res, "Server configuration error", 500);
  }

  // Accept refresh token from cookie, body, or header
  const token =
    req.cookies?.adminRefreshToken ??
    (req.body as Record<string, unknown>)?.refreshToken as string ??
    null;

  if (!token) {
    return sendError(res, "No refresh token provided", 401);
  }

  let decoded: AdminTokenPayload;
  try {
    decoded = jwt.verify(token, ADMIN_JWT_SECRET, {
      algorithms: ["HS256"],
    }) as AdminTokenPayload;
  } catch {
    return sendError(res, "Unauthorized: Invalid or expired refresh token", 401);
  }

  if (decoded.typ !== "refresh") {
    return sendError(
      res,
      "Unauthorized: Access token cannot be used for refresh",
      401,
    );
  }

  // Fail-open for Redis, same as user path
  const isBlacklisted = (await safeRedis.get(
    `admin:blacklist:${token}`,
  )) !== null;
  if (isBlacklisted) {
    return sendError(res, "Unauthorized: Refresh token has been invalidated", 401);
  }

  req.adminUser = decoded;
  next();
};
