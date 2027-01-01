jest.mock("../lib/baas.js", () => ({
  getCustomerVerification: jest.fn(),
  createDepositAccountWithDetails: jest.fn(),
}));
jest.mock("../lib/cache.js", () => ({
  cache: { del: jest.fn() },
  CACHE_KEYS: { userProfile: (id: string) => `user:profile:${id}` },
}));

var testMockPrisma: any;
jest.mock("../lib/prisma.js", () => {
  testMockPrisma = {
    kycRecord: {
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
  };
  return { __esModule: true, default: testMockPrisma };
});

import { KycService } from "../src/services/kyc.service.ts";

describe("KYC submission status", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("records a pending submission so the user can resume later", async () => {
    testMockPrisma.kycRecord.findFirst.mockResolvedValue(null);

    await KycService.markSubmitted("user-1", 1);

    expect(testMockPrisma.kycRecord.create).toHaveBeenCalledWith({
      data: { userId: "user-1", tier: 1 },
    });
  });

  it("marks the pending KYC record verified after approval", async () => {
    testMockPrisma.kycRecord.findFirst
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce({ id: "kyc-1" });

    await KycService.markVerified("user-1", 1);

    expect(testMockPrisma.kycRecord.update).toHaveBeenCalledWith({
      where: { id: "kyc-1" },
      data: { verifiedAt: expect.any(Date) },
    });
  });

  it("reports a saved submission as pending until Tier 1 is approved", async () => {
    testMockPrisma.user.findUnique.mockResolvedValue({
      kycTier: 0,
      accountNumber: null,
      bankName: null,
      accountName: null,
      showAccountModal: false,
      kycRecords: [{ verifiedAt: null }],
    });

    await expect(KycService.getStatus("user-1")).resolves.toMatchObject({
      kycTier: 0,
      verificationStatus: "pending",
    });
  });
});
