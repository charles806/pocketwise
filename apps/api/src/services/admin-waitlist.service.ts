import prisma from "../lib/prisma.js";
import type { AdminWaitlistQueryInput } from "../validators/admin-query.validator.js";

export const adminWaitlistService = {
  async list(query: AdminWaitlistQueryInput) {
    const { page, limit, q, isEligibleForBonus } = query;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = {};

    if (q) {
      where.email = { contains: q, mode: "insensitive" };
    }

    if (isEligibleForBonus !== undefined) {
      where.isEligibleForBonus = isEligibleForBonus;
    }

    const [entries, totalCount] = await Promise.all([
      prisma.waitlist.findMany({
        where: where as any,
        orderBy: { createdAt: "desc" },
        take: limit,
        skip,
        select: {
          id: true,
          email: true,
          isEligibleForBonus: true,
          createdAt: true,
        },
      }),
      prisma.waitlist.count({ where: where as any }),
    ]);

    return {
      entries,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.ceil(totalCount / limit),
      },
    };
  },

  async exportCsv(
    q?: string,
    isEligibleForBonus?: boolean,
  ): Promise<string> {
    const where: Record<string, unknown> = {};

    if (q) {
      where.email = { contains: q, mode: "insensitive" };
    }

    if (isEligibleForBonus !== undefined) {
      where.isEligibleForBonus = isEligibleForBonus;
    }

    const entries = await prisma.waitlist.findMany({
      where: where as any,
      orderBy: { createdAt: "desc" },
      select: {
        email: true,
        isEligibleForBonus: true,
        createdAt: true,
      },
    });

    // RFC-4180 CSV with proper quoting
    const escapeCsv = (value: string | boolean | Date): string => {
      const str =
        typeof value === "boolean"
          ? value
            ? "Yes"
            : "No"
          : value instanceof Date
            ? value.toISOString()
            : String(value);
      // Wrap in quotes if it contains comma, quote, or newline
      if (/[",\n\r]/.test(str)) {
        return `"${str.replace(/"/g, '""')}"`;
      }
      return str;
    };

    const header = "email,is_eligible_for_bonus,created_at";
    const rows = entries.map(
      (e) =>
        `${escapeCsv(e.email)},${escapeCsv(e.isEligibleForBonus)},${escapeCsv(e.createdAt)}`,
    );

    return [header, ...rows].join("\n");
  },
};
