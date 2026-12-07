// Onboarding completion flow tests
jest.mock("../src/lib/mail.ts", () => ({
  sendWelcomeEmail: jest.fn(),
  sendOtpEmail: jest.fn(),
}));
jest.mock("../src/lib/sms.ts", () => ({
  sendSMS: jest.fn(),
  formatNigerianPhone: jest.fn(),
}));
jest.mock("../src/lib/baas.ts", () => ({ createCustomer: jest.fn() }));
jest.mock("../src/lib/redis.ts", () => ({
  redis: { incr: jest.fn(), expire: jest.fn(), del: jest.fn() },
  safeRedis: { get: jest.fn(), setex: jest.fn() },
}));
jest.mock("../src/lib/cache.ts", () => ({
  cache: { get: jest.fn(), set: jest.fn(), del: jest.fn() },
  CACHE_KEYS: { userProfile: (id: string) => `user:profile:${id}` },
  TTL: {},
}));

var testMockPrisma: any;
jest.mock("../lib/prisma.js", () => {
  testMockPrisma = {
    user: { findUnique: jest.fn(), update: jest.fn() },
  };
  return { __esModule: true, default: testMockPrisma };
});

import { authService } from "../src/services/auth.service.ts";
import { cache } from "../src/lib/cache.ts";

const completeUser = {
  transferPin: "hashed-pin",
  primaryGoal: "save_more",
  addressLine1: "1 Main Street",
  city: "Lagos",
  state: "Lagos",
};

describe("authService.completeOnboarding", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("rejects a missing user", async () => {
    testMockPrisma.user.findUnique.mockResolvedValue(null);

    await expect(authService.completeOnboarding("missing")).rejects.toMatchObject({
      statusCode: 404,
    });
  });

  it.each([
    ["transfer PIN", { ...completeUser, transferPin: null }],
    ["primary goal", { ...completeUser, primaryGoal: null }],
    ["address line", { ...completeUser, addressLine1: null }],
    ["city", { ...completeUser, city: null }],
    ["state", { ...completeUser, state: null }],
  ])("rejects when %s is missing", async (_label, user) => {
    testMockPrisma.user.findUnique.mockResolvedValue(user);

    await expect(authService.completeOnboarding("user-1")).rejects.toMatchObject({
      statusCode: 400,
    });
    expect(testMockPrisma.user.update).not.toHaveBeenCalled();
  });

  it("marks onboarding complete and invalidates the profile cache", async () => {
    testMockPrisma.user.findUnique.mockResolvedValue(completeUser);
    testMockPrisma.user.update.mockResolvedValue({
      id: "user-1",
      onboardingComplete: true,
      primaryGoal: "save_more",
    });

    const result = await authService.completeOnboarding("user-1");

    expect(testMockPrisma.user.update).toHaveBeenCalledWith({
      where: { id: "user-1" },
      data: { onboardingComplete: true },
      select: {
        id: true,
        onboardingComplete: true,
        primaryGoal: true,
      },
    });
    expect(cache.del).toHaveBeenCalledWith("user:profile:user-1");
    expect(result.onboardingComplete).toBe(true);
  });
});
