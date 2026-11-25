import prisma from "../lib/prisma.js";

const getDayBounds = (date: Date) => {
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);

    const end = new Date(start);
    end.setDate(end.getDate() + 1);

    return { start, end };
};

const analyticsService = {
    async userMetric(date: Date = new Date()) {
        const { start, end } = getDayBounds(date);

        const [
            newSignups,
            totalUsers,
            completeOnboarding,
            incompleteOnboarding,
            tier0,
            tier1,
            tier2,
            tier3,
        ] = await Promise.all([
            prisma.user.count({
                where: {
                    createdAt: {
                        gte: start,
                        lt: end,
                    },
                },
            }),
            prisma.user.count({
                where: {
                    createdAt: {
                        lt: end,
                    },
                },
            }),
            prisma.user.count({
                where: {
                    onboardingComplete: true,
                    createdAt: {
                        lt: end,
                    },
                },
            }),
            prisma.user.count({
                where: {
                    onboardingComplete: false,
                    createdAt: {
                        lt: end,
                    },
                },
            }),
            prisma.user.count({
                where: {
                    kycTier: 0,
                    createdAt: {
                        lt: end,
                    },
                },
            }),
            prisma.user.count({
                where: {
                    kycTier: 1,
                    createdAt: {
                        lt: end,
                    },
                },
            }),
            prisma.user.count({
                where: {
                    kycTier: 2,
                    createdAt: {
                        lt: end,
                    },
                },
            }),
            prisma.user.count({
                where: {
                    kycTier: 3,
                    createdAt: {
                        lt: end,
                    },
                },
            }),
        ]);

        return {
            newSignups,
            totalUsers,
            onboarding: {
                complete: completeOnboarding,
                incomplete: incompleteOnboarding,
            },
            kycDistribution: {
                tier0,
                tier1,
                tier2,
                tier3,
            },
        };
    },

    async transactionMetric(date: Date = new Date()) {
        const { start, end } = getDayBounds(date);


        const [successfulTransactionCount, successfulTransferVolume] = await Promise.all([
            prisma.transaction.count({
                where: {
                    status: "success",
                    createdAt: {
                        gte: start,
                        lt: end
                    }
                }
            }),

            prisma.transaction.aggregate({
                where: {
                    status: "success",
                    createdAt: {
                        gte: start,
                        lt: end
                    },
                },
                _sum: {
                    amount: true
                }
            })
        ])
        const successfulVolume = successfulTransferVolume._sum.amount ?? 0;
        return { successfulTransactionCount, successfulVolume }
    },

    async savingGoalMetric() {
        const [activeGoals, pausedGoals, completeGoals] = await Promise.all([
            prisma.savingsGoal.count({
                where: {
                    status: "ACTIVE",
                    isCompleted: false,
                    deletedAt: null
                }
            }),

            prisma.savingsGoal.count({
                where: {
                    status: "PAUSED",
                    deletedAt: null
                }
            }),

            prisma.savingsGoal.count({
                where: {
                    isCompleted: true,
                    deletedAt: null
                }
            })
        ])

        return { activeGoals, pausedGoals, completeGoals }
    },

    async walletMetric() {
        const [spend, savings, emergency, flex] = await Promise.all([
            prisma.wallet.aggregate({ where: { type: "spend" }, _sum: { balance: true } }),
            prisma.wallet.aggregate({ where: { type: "savings" }, _sum: { balance: true } }),
            prisma.wallet.aggregate({ where: { type: "emergency" }, _sum: { balance: true } }),
            prisma.wallet.aggregate({ where: { type: "flex" }, _sum: { balance: true } }),
        ]);

        return {
            totalSpendWalletBalance: spend._sum.balance ?? 0,
            totalSavingsWalletBalance: savings._sum.balance ?? 0,
            totalEmergencyWalletBalance: emergency._sum.balance ?? 0,
            totalFlexWalletBalance: flex._sum.balance ?? 0,
        };
    },

    async waitlistMetric(date: Date = new Date()) {
        const { start, end } = getDayBounds(date);

        const [waitlistSize, newWaitlistSignups, waitlistEmails] = await Promise.all([
            prisma.waitlist.count({ where: { createdAt: { lt: end } } }),
            prisma.waitlist.count({ where: { createdAt: { gte: start, lt: end } } }),
            prisma.waitlist.findMany({
                where: { createdAt: { lt: end } },
                select: { email: true },
            }),
        ]);

        const emails = waitlistEmails.map((w) => w.email);
        const converted = emails.length
            ? await prisma.user.count({
                where: { email: { in: emails }, createdAt: { lt: end } },
            })
            : 0;

        return {
            waitlistSize,
            newWaitlistSignups,
            converted,
            conversionRate: waitlistSize > 0 ? converted / waitlistSize : 0,
        };
    },

    async kycMetric(date: Date = new Date()) {
        const { end } = getDayBounds(date);

        const [totalUsers, completedUsers] = await Promise.all([
            prisma.user.count({ where: { createdAt: { lt: end } } }),
            prisma.user.count({ where: { kycTier: { gte: 2 }, createdAt: { lt: end } } }),
        ]);

        return {
            totalUsers,
            completedUsers,
            completionRate: totalUsers > 0 ? completedUsers / totalUsers : 0,
        };
    },

    async transactionVolumeByType(date: Date = new Date()) {
        const { start, end } = getDayBounds(date);

        const [deposit, transfer, p2p, other] = await Promise.all([
            prisma.transaction.aggregate({
                where: { type: "deposit", status: "success", createdAt: { gte: start, lt: end } },
                _sum: { amount: true },
                _count: true,
            }),
            prisma.transaction.aggregate({
                where: { type: "transfer", status: "success", createdAt: { gte: start, lt: end } },
                _sum: { amount: true },
                _count: true,
            }),
            prisma.transaction.aggregate({
                where: { type: "internal_transfer", status: "success", createdAt: { gte: start, lt: end } },
                _sum: { amount: true },
                _count: true,
            }),
            prisma.transaction.aggregate({
                where: {
                    type: { notIn: ["deposit", "transfer", "internal_transfer"] },
                    status: "success",
                    createdAt: { gte: start, lt: end },
                },
                _sum: { amount: true },
                _count: true,
            }),
        ]);

        return {
            deposit: { volume: deposit._sum.amount ?? 0, count: deposit._count },
            transfer: { volume: transfer._sum.amount ?? 0, count: transfer._count },
            p2p: { volume: p2p._sum.amount ?? 0, count: p2p._count },
            other: { volume: other._sum.amount ?? 0, count: other._count },
        };
    },
};

export default analyticsService;
