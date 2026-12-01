import prisma from "../lib/prisma";
import bcrypt from "bcrypt";
import jwt, { JwtPayload } from "jsonwebtoken";
import { safeRedis } from "../lib/redis";

const ANALYTICS_JWT_SECRET = process.env.ANALYTICS_JWT_SECRET;
const ANALYTICS_JWT_AUDIENCE = "analytics-panel";
const ACCESS_TOKEN_EXPIRY = "15m";
const REFRESH_TOKEN_EXPIRY = "7d";
const REFRESH_BLACKLIST_TTL_SECONDS = 7 * 24 * 60 * 60;


const DUMMY_PASSWORD_HASH =
    "$2b$12$/MTRNW2HpFD.3kDWKYb8J.pveWC/E0nuNJ494fxIxTJIK5R.3FHuG";

if (!ANALYTICS_JWT_SECRET) {
    throw new Error(
        "ANALYTICS_JWT_SECRET is required but not set — the analytics panel cannot start without it",
    );
}

interface AnalyticsTokenPayload {
    id: string;
    email: string;
    name: string;
    typ: "access" | "refresh";
 exp?: number;
}

function getBlacklistKey(token: string): string {
    return `analytics:blacklist:${token}`;
}

function signToken(payload: AnalyticsTokenPayload): string {
    const expiresIn =
        payload.typ === "access" ? ACCESS_TOKEN_EXPIRY : REFRESH_TOKEN_EXPIRY;

    return jwt.sign(payload, ANALYTICS_JWT_SECRET!, {
        algorithm: "HS256",
        audience: ANALYTICS_JWT_AUDIENCE,
        expiresIn,
    });
}

function verifyToken(token: string): AnalyticsTokenPayload {
    const decoded = jwt.verify(token, ANALYTICS_JWT_SECRET!, {
        algorithms: ["HS256"],
        audience: ANALYTICS_JWT_AUDIENCE,
    });

    if (typeof decoded !== "object" || decoded === null) {
        throw new Error("Invalid token payload");
    }

    const { id, email, name, typ, exp } = decoded as JwtPayload;

    if (
        typeof id !== "string" ||
        typeof email !== "string" ||
        typeof name !== "string" ||
        (typ !== "access" && typ !== "refresh") ||
        typeof exp !== "number"
    ) {
        throw new Error("Malformed token claims");
    }

    return { id, email, name, typ, exp };
}

export const analyticsAuthService = {
    async login(email: string, password: string) {
        const normalized = email.toLowerCase().trim();

        const analytics = await prisma.analyticsUser.findUnique({
            where: {
                email: normalized,
            },
            select: {
                id: true,
                email: true,
                name: true,
                passwordHash: true,
            },
        });

        const hashToCompare = analytics?.passwordHash ?? DUMMY_PASSWORD_HASH;
        const valid = await bcrypt.compare(password, hashToCompare);

        if (!analytics || !valid) {
            const error = new Error("Invalid email or password") as any;
            error.statusCode = 401;
            throw error;
        }

        const accessToken = signToken({
            id: analytics.id,
            email: analytics.email,
            name: analytics.name,
            typ: "access",
        });

        const refreshToken = signToken({
            id: analytics.id,
            email: analytics.email,
            name: analytics.name,
            typ: "refresh",
        });

        prisma.analyticsUser
            .update({
                where: { id: analytics.id },
                data: { lastLoginAt: new Date() },
            })
            .catch((error) =>
                console.error(
                    "[analyticsAuthService] failed to update lastLoginAt:",
                    error,
                ),
            );

        return {
            accessToken,
            refreshToken,
            analytics: {
                id: analytics.id,
                email: analytics.email,
                name: analytics.name,
            },
        };
    },

    async refresh(refreshToken: string) {
        let decoded: AnalyticsTokenPayload;
        try {
            decoded = verifyToken(refreshToken);
        } catch {
            const error = new Error("Invalid or expired refresh token") as any;
            error.statusCode = 401;
            throw error;
        }

        if (decoded.typ !== "refresh") {
            const error = new Error("Invalid token type") as any;
            error.statusCode = 401;
            throw error;
        }

        const analytics = await prisma.analyticsUser.findUnique({
            where: {
                id: decoded.id,
            },
            select: { id: true },
        });
        if (!analytics) {
            const error = new Error("Analytics account no longer exists") as any;
            error.statusCode = 401;
            throw error;
        }

        const ttl = (decoded.exp as number) - Math.floor(Date.now() / 1000);
        if (ttl <= 0) {
            const error = new Error("Token expired") as any;
            error.statusCode = 401;
            throw error;
        }
        const blacklistKey = getBlacklistKey(refreshToken);
        const claimed = await safeRedis.set(
            blacklistKey,
            "1",
            { ex: ttl, nx: true },
        );

        if (!claimed) {
            throw Object.assign(new Error("Token has been invalidated"), {
                statusCode: 401,
            });
        }

        const newRefreshToken = signToken({
            id: decoded.id,
            email: decoded.email,
            name: decoded.name,
            typ: "refresh",
        });

        const accessToken = signToken({
            id: decoded.id,
            email: decoded.email,
            name: decoded.name,
            typ: "access",
        });

        return { accessToken, refreshToken: newRefreshToken };
    },

    async me(analyticsId: string) {
        const analytics = await prisma.analyticsUser.findUnique({
            where: {
                id: analyticsId,
            },
            select: {
                id: true,
                email: true,
                name: true,
                createdAt: true,
                lastLoginAt: true,
            },
        });

        if (!analytics) {
            const error = new Error("Analytics account not found") as any;
            error.statusCode = 404;
            throw error;
        }

        return analytics;
    },

    async logout(refreshToken: string) {
        let decoded: AnalyticsTokenPayload;
        try {
            decoded = verifyToken(refreshToken);
        } catch {
            const error = new Error("Invalid or expired refresh token") as any;
            error.statusCode = 401;
            throw error;
        }

        if (decoded.typ !== "refresh") {
            const error = new Error("Invalid token type") as any;
            error.statusCode = 401;
            throw error;
        }

        const now = Math.floor(Date.now() / 1000);
        const exp = decoded.exp ?? 0;
        if (exp <= now) {
            const error = new Error("Token expired") as any;
            error.statusCode = 401;
            throw error;
        }

        const ttl = exp - now;
        const key = getBlacklistKey(refreshToken);
        const claimed = await safeRedis.set(key, "1", { ex: ttl, nx: true });

        if (claimed === undefined) {
            const error = new Error("Redis unavailable") as any;
            error.statusCode = 503;
            throw error;
        }
        if (!claimed) {
            return { success: true, alreadyInvalidated: true };
        }

        return { success: true };
    }
};
