jest.mock("../src/lib/mail.ts", () => ({
  sendWelcomeEmail: jest.fn(),
  sendOtpEmail: jest.fn().mockResolvedValue(undefined),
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
  CACHE_KEYS: {
    userProfile: (id: string) => `user:profile:${id}`,
    pinOtpResetEmail: (email: string) =>
      `pin:otp:reset:email:${email.toLowerCase()}`,
    pinResetTokenEmail: (email: string) =>
      `pin:resetToken:email:${email.toLowerCase()}`,
  },
  TTL: { OTP: 600, RESET_TOKEN: 300 },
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
import { redis } from "../src/lib/redis.ts";
import { sendOtpEmail } from "../src/lib/mail.ts";

describe("email PIN recovery", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("sends a PIN-specific OTP for a normalized email", async () => {
    testMockPrisma.user.findUnique.mockResolvedValue({
      email: "person@example.com",
      firstName: "Person",
    });

    await authService.forgotPinByEmail(" Person@Example.com ");

    expect(testMockPrisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: "person@example.com" },
      select: { email: true, firstName: true },
    });
    expect(cache.set).toHaveBeenCalledWith(
      "pin:otp:reset:email:person@example.com",
      expect.stringMatching(/^\d{6}$/),
      600,
    );
    expect(sendOtpEmail).toHaveBeenCalledWith(
      "person@example.com",
      expect.stringMatching(/^\d{6}$/),
      "Person",
      "pin",
    );
  });

  it("keeps the response generic when the email is not registered", async () => {
    testMockPrisma.user.findUnique.mockResolvedValue(null);

    const result = await authService.forgotPinByEmail("person@example.com");

    expect(result.message).toMatch(/if an account/i);
    expect(cache.set).not.toHaveBeenCalled();
    expect(sendOtpEmail).not.toHaveBeenCalled();
  });

  it("exchanges a valid email OTP for a short-lived reset token", async () => {
    jest.mocked(cache.get).mockResolvedValueOnce("123456");
    jest.mocked(redis.incr).mockResolvedValueOnce(1);
    jest.mocked(redis.expire).mockResolvedValueOnce(1);
    jest.mocked(redis.del).mockResolvedValueOnce(1);

    const result = await authService.verifyPinEmailOtp(
      "Person@Example.com",
      "123456",
    );

    expect(result.success).toBe(true);
    expect(cache.del).toHaveBeenCalledWith(
      "pin:otp:reset:email:person@example.com",
    );
    expect(cache.set).toHaveBeenCalledWith(
      "pin:resetToken:email:person@example.com",
      expect.stringMatching(/^[a-f0-9]{64}$/),
      300,
    );
  });

  it("does not issue a reset token for an invalid OTP", async () => {
    jest.mocked(cache.get).mockResolvedValueOnce("123456");
    jest.mocked(redis.incr).mockResolvedValueOnce(1);
    jest.mocked(redis.expire).mockResolvedValueOnce(1);

    await expect(
      authService.verifyPinEmailOtp("person@example.com", "000000"),
    ).rejects.toMatchObject({ statusCode: 400 });
    expect(cache.set).not.toHaveBeenCalled();
  });

  it("resets the PIN only with a valid email reset token", async () => {
    jest.mocked(cache.get).mockResolvedValueOnce("verified-token");
    testMockPrisma.user.update.mockResolvedValue({});

    const result = await authService.resetPinByEmail(
      "Person@Example.com",
      "verified-token",
      "4826",
      "4826",
    );

    expect(testMockPrisma.user.update).toHaveBeenCalledWith({
      where: { email: "person@example.com" },
      data: {
        transferPin: expect.any(String),
        pinAttemptCount: 0,
        pinLockedUntil: null,
      },
    });
    expect(cache.del).toHaveBeenCalledWith(
      "pin:resetToken:email:person@example.com",
    );
    expect(result.success).toBe(true);
  });
});
