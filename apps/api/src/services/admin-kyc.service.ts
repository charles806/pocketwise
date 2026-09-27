import prisma from "../lib/prisma.js";
import type { AdminKycQueryInput } from "../validators/admin-query.validator.js";

export const adminKycService = {
  async list(query: AdminKycQueryInput) {
    const { page, limit, tier, status, q } = query;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (q) {
      where.OR = [
        { email: { contains: q, mode: "insensitive" } },
        { userName: { contains: q, mode: "insensitive" } },
        { phone: { contains: q, mode: "insensitive" } },
      ];
    }

    if (tier !== undefined) {
      where.kycTier = tier;
    }

    // Derived status filter: we need to join on KycRecord to check verifiedAt.
    // For "verified" → user has at least one KycRecord with verifiedAt != null.
    // For "submitted" → user has at least one KycRecord with verifiedAt == null.
    // For "not_started" → user has kycTier == 0 AND no KycRecords.
    if (status === "verified") {
      where.kycRecords = { some: { verifiedAt: { not: null } } };
    } else if (status === "submitted") {
      where.kycRecords = { some: { verifiedAt: null } };
    } else if (status === "not_started") {
      where.kycTier = 0;
      where.kycRecords = { none: {} };
    }

    const [users, totalCount] = await Promise.all([
      prisma.user.findMany({
        where: where as any,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip,
        select: {
          id: true,
          firstName: true,
          lastName: true,
          email: true,
          userName: true,
          kycTier: true,
          isFrozen: true,
          createdAt: true,
          kycRecords: {
            select: {
              tier: true,
              bvnHash: true,
              ninHash: true,
              verifiedAt: true,
              createdAt: true,
            },
            orderBy: { createdAt: "desc" },
          },
        },
      }),
      prisma.user.count({ where: where as any }),
    ]);

    return {
      users: users.map((u) => ({
        ...u,
        // Derived status from the latest KycRecord
        kycStatus:
          u.kycRecords.length === 0
            ? "not_started"
            : u.kycRecords.some((r) => r.verifiedAt !== null)
              ? "verified"
              : "submitted",
      })),
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    };
  },
};
