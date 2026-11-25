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
};

export default analyticsService;
