import type { Request, Response } from "express";
import { sendSuccess, sendError } from "../utils/response.js";
import { adminAuthService } from "../services/admin-auth.service.js";

const ACCESS_TOKEN_MAX_AGE = 15 * 60 * 1000; // 15 minutes
const REFRESH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days

function setRefreshCookie(res: Response, token: string) {
  res.cookie("adminRefreshToken", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: REFRESH_TOKEN_MAX_AGE,
  });
}

export const adminLogin = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const result = await adminAuthService.login(email, password);

    setRefreshCookie(res, result.refreshToken);

    const isMobile = req.headers["x-client-type"] === "mobile";
    sendSuccess(res, "Login successful", {
      accessToken: result.accessToken,
      admin: result.admin,
      ...(isMobile ? { refreshToken: result.refreshToken } : {}),
    });
  } catch (error) {
    const message = getErrorMessage(error, "Error logging in");
    const status = (error as any)?.statusCode || 500;
    sendError(res, message, status);
  }
};

export const adminRefresh = async (req: Request, res: Response) => {
  try {
    const isMobile = req.headers["x-client-type"] === "mobile";
    const refreshToken = isMobile
      ? (req.body?.refreshToken ?? req.cookies?.adminRefreshToken)
      : req.cookies?.adminRefreshToken;

    if (!refreshToken) {
      return res.status(200).json({
        success: false,
        message: "No refresh token provided",
      });
    }

    const result = await adminAuthService.refresh(refreshToken);

    if (result.refreshToken) {
      setRefreshCookie(res, result.refreshToken);
    }

    sendSuccess(res, "Token refreshed", {
      accessToken: result.accessToken,
      ...(isMobile ? { refreshToken: result.refreshToken } : {}),
    });
  } catch (error) {
    const message =
      getErrorMessage(error, "Error refreshing token");
    const status = (error as any)?.statusCode || 500;

    if (status === 401) {
      res.clearCookie("adminRefreshToken", {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      });
    }
    sendError(res, message, status);
  }
};

export const adminLogout = async (req: Request, res: Response) => {
  try {
    res.clearCookie("adminRefreshToken", {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
    });

    const isMobile = req.headers["x-client-type"] === "mobile";
    const token = isMobile
      ? (req.body?.refreshToken ?? req.cookies?.adminRefreshToken)
      : req.cookies?.adminRefreshToken;

    if (token) {
      const { safeRedis } = await import("../lib/redis.js");
      await safeRedis.setex(`admin:blacklist:${token}`, 7 * 24 * 60 * 60, "1");
    }

    sendSuccess(res, "Logged out successfully");
  } catch (error) {
    const message = getErrorMessage(error, "Error logging out");
    const status = (error as any)?.statusCode || 500;
    sendError(res, message, status);
  }
};

export const adminMe = async (req: Request, res: Response) => {
  try {
    const adminId = req.adminUser?.id;
    if (!adminId) {
      return sendError(res, "Unauthorized", 401);
    }

    const result = await adminAuthService.me(adminId);
    sendSuccess(res, "Admin profile fetched", result);
  } catch (error) {
    const message = getErrorMessage(error, "Error fetching profile");
    const status = (error as any)?.statusCode || 500;
    sendError(res, message, status);
  }
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (
    error &&
    typeof error === "object" &&
    typeof (error as { statusCode?: unknown }).statusCode === "number" &&
    Number((error as { statusCode?: number }).statusCode) < 500 &&
    typeof (error as { message?: unknown }).message === "string"
  ) {
    return (error as { message: string }).message;
  }
  console.error("[AdminAuth] Error:", error);
  return fallback;
}
