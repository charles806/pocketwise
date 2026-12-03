
import { Request, Response, NextFunction } from "express";
import jwt, { JwtPayload } from "jsonwebtoken";
import { sendError } from "../utils/response";

const ANALYTICS_JWT_SECRET = process.env.ANALYTICS_JWT_SECRET;
const ANALYTICS_JWT_AUDIENCE = "analytics-panel";

if (!ANALYTICS_JWT_SECRET) {
    throw new Error("ANALYTICS_JWT_SECRET is required");
}

export const requireAnalyticsAuth = (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader?.startsWith("Bearer ")) {
            return sendError(res, "Authentication required", 401);
        }

        const token = authHeader.split(" ")[1];

        if (!token) {
            return sendError(res, "Invalid authorization header", 401);
        }

        const decoded = jwt.verify(token, ANALYTICS_JWT_SECRET, {
            algorithms: ["HS256"],
            audience: ANALYTICS_JWT_AUDIENCE,
        });

        if (typeof decoded !== "object" || decoded === null) {
            return sendError(res, "Invalid token", 401);
        }

        const { id, email, name, typ, exp } = decoded as JwtPayload;

        if (
            typeof id !== "string" ||
            typeof email !== "string" ||
            typeof name !== "string" ||
            typ !== "access" ||
            typeof exp !== "number"
        ) {
            return sendError(res, "Invalid access token", 401);
        }

        req.analyticsUser = {
            id,
            email,
            name,
            typ: "access"
        }

        next();
    } catch {
        return sendError(res, "Invalid or expired access token", 401);
    }
};
