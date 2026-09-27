import prisma from "../lib/prisma.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import { safeRedis } from "../lib/redis.js";

const ADMIN_JWT_SECRET = process.env.ADMIN_JWT_SECRET;
const ACCESS_TOKEN_EXPIRY = "15m";
const REFRESH_TOKEN_EXPIRY = "7d";

if (!ADMIN_JWT_SECRET) {
  throw new Error(
    "ADMIN_JWT_SECRET is required but not set — the admin panel cannot start without it",
  );
}

interface AdminTokenPayload {
  id: string;
  email: string;
  name: string;
  typ: "access" | "refresh";
}

function signToken(payload: AdminTokenPayload): string {
  return jwt.sign(payload, ADMIN_JWT_SECRET!, { algorithm: "HS256" });
}

function verifyToken(token: string): AdminTokenPayload {
  return jwt.verify(token, ADMIN_JWT_SECRET!, {
    algorithms: ["HS256"],
  }) as AdminTokenPayload;
}

// ── Helpers ────────────────────────────────────────────────────────────────

function safeCompare(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return require("crypto").timingSafeEqual(bufA, bufB);
}

const BCRYPT_ROUNDS = 12;

// ── Service ────────────────────────────────────────────────────────────────

export const adminAuthService = {
  async login(email: string, password: string) {
    const normalized = email.toLowerCase().trim();

    const admin = await prisma.adminUser.findUnique({
      where: { email: normalized },
      select: {
        id: true,
        email: true,
        name: true,
        passwordHash: true,
      },
    });

    if (!admin) {
      const error = new Error("Invalid email or password") as any;
      error.statusCode = 401;
      throw error;
    }

    const valid = await bcrypt.compare(password, admin.passwordHash);
    if (!valid) {
      const error = new Error("Invalid email or password") as any;
      error.statusCode = 401;
      throw error;
    }

    const accessToken = signToken({
      id: admin.id,
      email: admin.email,
      name: admin.name,
      typ: "access",
    });

    const refreshToken = signToken({
      id: admin.id,
      email: admin.email,
      name: admin.name,
      typ: "refresh",
    });

    // Record login time — best-effort, must not fail the login
    prisma.adminUser
      .update({
        where: { id: admin.id },
        data: { lastLoginAt: new Date() },
      })
      .catch((error) =>
        console.error("[adminAuthService] failed to update lastLoginAt:", error),
      );

    return {
      accessToken,
      refreshToken,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
      },
    };
  },

  async refresh(refreshToken: string) {
    let decoded: AdminTokenPayload;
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

    const admin = await prisma.adminUser.findUnique({
      where: { id: decoded.id },
      select: { id: true },
    });
    if (!admin) {
      const error = new Error("Admin account no longer exists") as any;
      error.statusCode = 401;
      throw error;
    }

    // Fail-open for Redis — cache outage must never invalidate a valid token
    const isBlacklisted =
      (await safeRedis.get(`admin:blacklist:${refreshToken}`)) !== null;
    if (isBlacklisted) {
      throw Object.assign(new Error("Token has been invalidated"), {
        statusCode: 401,
      });
    }

    // Rotate: blacklist old refresh token and issue new pair
    await safeRedis.setex(
      `admin:blacklist:${refreshToken}`,
      7 * 24 * 60 * 60,
      "1",
    );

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

  async me(adminId: string) {
    const admin = await prisma.adminUser.findUnique({
      where: { id: adminId },
      select: {
        id: true,
        email: true,
        name: true,
        createdAt: true,
        lastLoginAt: true,
      },
    });

    if (!admin) {
      const error = new Error("Admin account not found") as any;
      error.statusCode = 404;
      throw error;
    }

    return admin;
  },
};
