import { Request, Response } from "express";
import { sendSuccess, sendError } from "../utils/response";
import { analyticsAuthService } from "../services/analytics-auth.service";
import { getErrorMessage } from "../utils/errors";

const ACCESS_TOKEN_MAX_AGE = 15 * 60 * 1000; // 15 minutes
const REFRESH_TOKEN_MAX_AGE = 7 * 24 * 60 * 60 * 1000; // 7 days

function setRefreshCookie(res: Response, token: string) {
res.cookie("analyticsRefreshToken", token, {
httpOnly: true,
secure: process.env.NODE_ENV === "production",
 sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
maxAge: REFRESH_TOKEN_MAX_AGE,
});
}

export const analyticsLogin = async (req: Request, res: Response) => {
  try {
    const { email, password } = req.body;
    const result = await analyticsAuthService.login(email, password);
    setRefreshCookie(res, result.refreshToken);
    const isMobile = req.headers["x-client-type"] === "mobile";
    sendSuccess(res, "Login successful", {
      accessToken: result.accessToken,
      analytics: result.analytics,
      ...(isMobile ? { refreshToken: result.refreshToken } : {}),
    });
  } catch (error) {
    const message = getErrorMessage(error, "Error logging in");
    const status = (error as any)?.statusCode || 500;
    sendError(res, message, status);
  }
};

export const analyticsRefresh = async (req: Request, res: Response) => {
  try {
    const isMobile = req.headers["x-client-type"] === "mobile";
    const refreshToken = isMobile
      ? (req.body?.refreshToken ?? req.cookies?.analyticsRefreshToken)
      : req.cookies?.analyticsRefreshToken;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        message: "No refresh token ",
      });
    }

    const result = await analyticsAuthService.refresh(refreshToken);

    if (result.refreshToken) {
      setRefreshCookie(res, result.refreshToken);
    }

    sendSuccess(res, "Token refreshed", {
      accessToken: result.accessToken,
      ...(isMobile ? { refreshToken: result.refreshToken } : {}),
    });
  } catch (error) {
    const message = getErrorMessage(error, "Error refreshing token");
    const status = (error as any)?.statusCode || 500;

    if (status === 401) {
res.clearCookie("analyticsRefreshToken", {
httpOnly: true,
secure: process.env.NODE_ENV === "production",
 sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
});
    }
    sendError(res, message, status);
  }
};

export const analyticsLogout = async (req: Request, res: Response) => {
  try {
res.clearCookie("analyticsRefreshToken", {
httpOnly: true,
secure: process.env.NODE_ENV === "production",
 sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
});

    const isMobile = req.headers["x-client-type"] === "mobile";
    const token = isMobile
      ? (req.body?.refreshToken ?? req.cookies?.analyticsRefreshToken)
      : req.cookies?.analyticsRefreshToken;

    if (token) {
      await analyticsAuthService.logout(token);
    }

    sendSuccess(res, "Logged out successfully");
  } catch (error) {
    const message = getErrorMessage(error, "Error logging out");
    const status = (error as any)?.statusCode || 500;
    sendError(res, message, status);
  }
};

export const analyticsMe = async (req: Request, res: Response) => {
  try {
    const analyticsId = req.analyticsUser?.id;
    if (!analyticsId) {
      return sendError(res, "Unauthorized", 401);
    }

    const result = await analyticsAuthService.me(analyticsId);
    sendSuccess(res, "Analytics profile fetched", result);
  } catch (error) {
    const message = getErrorMessage(error, "Error fetching profile");
    const status = (error as any)?.statusCode || 500;
    sendError(res, message, status);
  }
};
