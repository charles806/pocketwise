// Tier Limits Utility Tests
import {
  getTierLimits,
  getDailyTransferLimit,
  getTotalBalanceCap,
  checkDailyTransferLimit,
  checkTotalBalanceCap,
  TIER_LIMITS
} from '../src/utils/tier-limits.ts';
import { mockPrisma } from './mocks/prisma.ts';

describe('Tier Limits Configuration', () => {
  describe('TIER_LIMITS constant', () => {
    it('should have correct limits for tier 0 (unverified)', () => {
      expect(TIER_LIMITS[0]).toEqual({
        dailyTransferLimit: 0,
        totalBalanceCap: 0,
      });
    });

    it('should have correct limits for tier 1 (BVN verified)', () => {
      expect(TIER_LIMITS[1]).toEqual({
        dailyTransferLimit: 50_000,
        totalBalanceCap: 200_000,
      });
    });

    it('should have correct limits for tier 2 (Document verified)', () => {
      expect(TIER_LIMITS[2]).toEqual({
        dailyTransferLimit: 300_000,
        totalBalanceCap: 600_000,
      });
    });

    it('should have correct limits for tier 3 (Future)', () => {
      expect(TIER_LIMITS[3]).toEqual({
        dailyTransferLimit: 700_000,
        totalBalanceCap: 2_000_000,
      });
    });
  });

  describe('getTierLimits', () => {
    it('should return correct limits for tier 0', () => {
      expect(getTierLimits(0)).toEqual({ dailyTransferLimit: 0, totalBalanceCap: 0 });
    });

    it('should return correct limits for tier 1', () => {
      expect(getTierLimits(1)).toEqual({ dailyTransferLimit: 50_000, totalBalanceCap: 200_000 });
    });

    it('should return correct limits for tier 2', () => {
      expect(getTierLimits(2)).toEqual({ dailyTransferLimit: 300_000, totalBalanceCap: 600_000 });
    });

    it('should return correct limits for tier 3', () => {
      expect(getTierLimits(3)).toEqual({ dailyTransferLimit: 700_000, totalBalanceCap: 2_000_000 });
    });

    it('should default to tier 0 for unknown tiers', () => {
      expect(getTierLimits(99)).toEqual({ dailyTransferLimit: 0, totalBalanceCap: 0 });
      expect(getTierLimits(-1)).toEqual({ dailyTransferLimit: 0, totalBalanceCap: 0 });
    });
  });

  describe('getDailyTransferLimit', () => {
    it('should return correct daily transfer limit for each tier', () => {
      expect(getDailyTransferLimit(0)).toBe(0);
      expect(getDailyTransferLimit(1)).toBe(50_000);
      expect(getDailyTransferLimit(2)).toBe(300_000);
      expect(getDailyTransferLimit(3)).toBe(700_000);
    });
  });

  describe('getTotalBalanceCap', () => {
    it('should return correct total balance cap for each tier', () => {
      expect(getTotalBalanceCap(0)).toBe(0);
      expect(getTotalBalanceCap(1)).toBe(200_000);
      expect(getTotalBalanceCap(2)).toBe(600_000);
      expect(getTotalBalanceCap(3)).toBe(2_000_000);
    });
  });
});

describe('checkDailyTransferLimit', () => {
  const userId = 'test-user-id';
  const mockAggregate = mockPrisma.transaction.aggregate;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should allow transfer for tier 0 (no limit)', async () => {
    mockAggregate.mockResolvedValue({ _sum: { amount: null } });

    const result = await checkDailyTransferLimit(mockPrisma, userId, 0, 10000);

    expect(result.allowed).toBe(true);
    expect(result.limit).toBe(0);
    expect(result.currentDailyTotal).toBe(0);
    expect(result.remaining).toBe(0);
  });

  it('should allow transfer when under daily limit', async () => {
    mockAggregate.mockResolvedValue({ _sum: { amount: -10000 } }); // 10k already transferred

    const result = await checkDailyTransferLimit(mockPrisma, userId, 1, 20000); // tier 1 limit = 50k

    expect(result.allowed).toBe(true);
    expect(result.limit).toBe(50_000);
    expect(result.currentDailyTotal).toBe(10_000);
    expect(result.remaining).toBe(40_000);
    expect(result.projectedTotal).toBe(30_000); // 10k + 20k = 30k <= 50k
  });

  it('should deny transfer when would exceed daily limit', async () => {
    mockAggregate.mockResolvedValue({ _sum: { amount: -40000 } }); // 40k already transferred

    const result = await checkDailyTransferLimit(mockPrisma, userId, 1, 20000); // tier 1 limit = 50k

    expect(result.allowed).toBe(false);
    expect(result.limit).toBe(50_000);
    expect(result.currentDailyTotal).toBe(40_000);
    expect(result.remaining).toBe(10_000);
    expect(result.projectedTotal).toBe(60_000); // 40k + 20k = 60k > 50k
  });

  it('should deny transfer when exactly at limit', async () => {
    mockAggregate.mockResolvedValue({ _sum: { amount: -50000 } }); // 50k already transferred

    const result = await checkDailyTransferLimit(mockPrisma, userId, 1, 1); // tier 1 limit = 50k

    expect(result.allowed).toBe(false);
    expect(result.remaining).toBe(0);
  });

  it('should handle no previous transfers (null sum)', async () => {
    mockAggregate.mockResolvedValue({ _sum: { amount: null } });

    const result = await checkDailyTransferLimit(mockPrisma, userId, 2, 100000); // tier 2 limit = 300k

    expect(result.allowed).toBe(true);
    expect(result.currentDailyTotal).toBe(0);
    expect(result.remaining).toBe(300_000);
  });

  it('should use correct tier limits for tier 2 and 3', async () => {
    mockAggregate.mockResolvedValue({ _sum: { amount: -200000 } }); // 200k already

    // Tier 2: limit = 300k, current = 200k, proposed = 150k => projected = 350k > 300k => denied
    const resultTier2 = await checkDailyTransferLimit(mockPrisma, userId, 2, 150000);
    expect(resultTier2.allowed).toBe(false);
    expect(resultTier2.limit).toBe(300_000);

    // Tier 3: limit = 700k, current = 200k, proposed = 150k => projected = 350k <= 700k => allowed
    mockAggregate.mockResolvedValue({ _sum: { amount: -200000 } });
    const resultTier3 = await checkDailyTransferLimit(mockPrisma, userId, 3, 150000);
    expect(resultTier3.allowed).toBe(true);
    expect(resultTier3.limit).toBe(700_000);
  });
});

describe('checkTotalBalanceCap', () => {
  const userId = 'test-user-id';
  const mockFindMany = mockPrisma.wallet.findMany;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('should allow credit for tier 0 (no cap)', async () => {
    mockFindMany.mockResolvedValue([]);

    const result = await checkTotalBalanceCap(mockPrisma, userId, 0, 10000);

    expect(result.allowed).toBe(true);
    expect(result.cap).toBe(0);
    expect(result.currentTotalBalance).toBe(0);
    expect(result.remaining).toBe(0);
  });

  it('should allow credit when under balance cap', async () => {
    mockFindMany.mockResolvedValue([
      { balance: 50000 },
      { balance: 30000 },
      { balance: 10000 },
      { balance: 5000 },
    ]); // total = 95,000

    const result = await checkTotalBalanceCap(mockPrisma, userId, 1, 50000); // tier 1 cap = 200k

    expect(result.allowed).toBe(true);
    expect(result.cap).toBe(200_000);
    expect(result.currentTotalBalance).toBe(95_000);
    expect(result.incomingAmount).toBe(50_000);
    expect(result.projectedTotal).toBe(145_000);
    expect(result.remaining).toBe(105_000);
  });

  it('should deny credit when would exceed balance cap', async () => {
    mockFindMany.mockResolvedValue([
      { balance: 100000 },
      { balance: 60000 },
      { balance: 30000 },
      { balance: 10000 },
    ]); // total = 200,000

    const result = await checkTotalBalanceCap(mockPrisma, userId, 1, 10000); // tier 1 cap = 200k

    expect(result.allowed).toBe(false);
    expect(result.cap).toBe(200_000);
    expect(result.currentTotalBalance).toBe(200_000);
    expect(result.projectedTotal).toBe(210_000);
    expect(result.remaining).toBe(0);
  });

  it('should deny credit when exactly at cap', async () => {
    mockFindMany.mockResolvedValue([
      { balance: 100000 },
      { balance: 60000 },
      { balance: 30000 },
      { balance: 10000 },
    ]); // total = 200,000

    const result = await checkTotalBalanceCap(mockPrisma, userId, 1, 0); // tier 1 cap = 200k

    expect(result.allowed).toBe(false);
    expect(result.projectedTotal).toBe(200_000);
  });

  it('should use correct caps for tier 2 and 3', async () => {
    mockFindMany.mockResolvedValue([
      { balance: 400000 },
      { balance: 150000 },
      { balance: 50000 },
      { balance: 0 },
    ]); // total = 600,000

    // Tier 2: cap = 600k, current = 600k, incoming = 10k => projected = 610k > 600k => denied
    const resultTier2 = await checkTotalBalanceCap(mockPrisma, userId, 2, 10000);
    expect(resultTier2.allowed).toBe(false);
    expect(resultTier2.cap).toBe(600_000);

    // Tier 3: cap = 2M, current = 600k, incoming = 10k => projected = 610k <= 2M => allowed
    mockFindMany.mockResolvedValue([
      { balance: 400000 },
      { balance: 150000 },
      { balance: 50000 },
      { balance: 0 },
    ]);
    const resultTier3 = await checkTotalBalanceCap(mockPrisma, userId, 3, 10000);
    expect(resultTier3.allowed).toBe(true);
    expect(resultTier3.cap).toBe(2_000_000);
  });

  it('should handle empty wallets', async () => {
    mockFindMany.mockResolvedValue([]);

    const result = await checkTotalBalanceCap(mockPrisma, userId, 1, 10000);

    expect(result.allowed).toBe(true);
    expect(result.currentTotalBalance).toBe(0);
    expect(result.projectedTotal).toBe(10_000);
  });
});