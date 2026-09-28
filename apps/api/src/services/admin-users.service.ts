import prisma from "../lib/prisma.js";
import type { AdminUsersQueryInput } from "../validators/admin-query.validator.js";

// Explicit allow-list of what the admin panel may ever see for a user.
// Prisma throws on unknown keys in `select` even when set to `false`, so
// the `false` entries below double as documentation of what is deliberately
// excluded (secrets) rather than as a runtime guard — the real guard is that
// a field is only ever sent if it is listed as `true` here.
const USER_SELECT = {
  id: true,
  firstName: true,
  lastName: true,
  userName: true,
  email: true,
  phone: true,
  accountNumber: true,
  kycTier: true,
  isFrozen: true,
  createdAt: true,
  // The Anchor/BaaS account id is what freeze/unfreeze operate on. Exposing
  // it lets the UI show "no linked account" instead of failing opaquely.
  baasAccountId: true,
  // Deliberately never selected: passwordHash, transferPin, fcmToken,
  // profilePicture, dateOfBirth.
  passwordHash: false,
  transferPin: false,
  fcmToken: false,
  profilePicture: false,
} as const;

export const adminUsersService = {
  async list(query: AdminUsersQueryInput) {
    const { page, limit, q, kycTier, isFrozen, createdFrom, createdTo } = query;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (q) {
      where.OR = [
        { email: { contains: q, mode: "insensitive" } },
        { phone: { contains: q, mode: "insensitive" } },
        { accountNumber: { contains: q, mode: "insensitive" } },
        { userName: { contains: q, mode: "insensitive" } },
      ];
    }

    if (kycTier !== undefined) {
      where.kycTier = kycTier;
    }

    if (isFrozen !== undefined) {
      where.isFrozen = isFrozen;
    }

    if (createdFrom || createdTo) {
      where.createdAt = {
        ...(createdFrom ? { gte: createdFrom } : {}),
        ...(createdTo ? { lte: createdTo } : {}),
      };
    }

    const [users, totalCount] = await Promise.all([
      prisma.user.findMany({
        where: where as any,
        select: USER_SELECT,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip,
      }),
      prisma.user.count({ where: where as any }),
    ]);

    return {
      users,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    };
  },

  async detail(userId: string) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...USER_SELECT,
        addressLine1: true,
        addressLine2: true,
        city: true,
        state: true,
        postalCode: true,
        country: true,
        bankName: true,
        accountName: true,
      },
    });

    if (!user) {
      const error = new Error("User not found") as any;
      error.statusCode = 404;
      throw error;
    }

    const wallets = await prisma.wallet.findMany({
      where: { userId },
      select: { type: true, balance: true },
    });

    const kycRecords = await prisma.kycRecord.findMany({
      where: { userId },
      select: { tier: true, bvnHash: true, ninHash: true, verifiedAt: true, createdAt: true },
      orderBy: { createdAt: "desc" },
    });

    const recentTransactions = await prisma.transaction.findMany({
      where: { userId },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        id: true,
        type: true,
        amount: true,
        status: true,
        createdAt: true,
      },
    });

    const auditLogs = await prisma.adminAuditLog.findMany({
      where: { targetId: userId },
      orderBy: { createdAt: "desc" },
      take: 20,
      select: {
        action: true,
        createdAt: true,
        metadata: true,
        adminUser: { select: { name: true, email: true } },
      },
    });

    return {
      user,
      wallets: wallets.map((w) => ({ type: w.type, balance: Number(w.balance) })),
      kycRecords,
      recentTransactions: recentTransactions.map((t) => ({
        ...t,
        amount: Number(t.amount),
      })),
      auditLogs,
    };
  },
};
