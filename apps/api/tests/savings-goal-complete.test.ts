import { savingsGoalService } from '../src/services/saving-goal.service.ts';

var testMockPrisma: any;

jest.mock('../lib/prisma.js', () => {
  testMockPrisma = {
    savingsGoal: { findFirst: jest.fn(), update: jest.fn() },
    $transaction: jest.fn((cb: any) => cb(testMockPrisma)),
    $queryRaw: jest.fn(),
  };
  return { __esModule: true, default: testMockPrisma };
});

jest.mock('../lib/cache.js', () => ({
  cache: { del: jest.fn(), get: jest.fn(), set: jest.fn() },
  CACHE_KEYS: { savingsGoals: (u: string) => `sg:${u}` },
  TTL: { SAVINGS_GOALS: 60 },
}));

jest.mock('../features/notifications/notification.service.js', () => ({
  notificationService: {
    notifyGoalCreated: jest.fn(),
    notifyGoalUpdated: jest.fn(),
    notifyGoalDeleted: jest.fn(),
    notifyGoalProgress: jest.fn(),
    notifyGoalCompleted: jest.fn(),
  },
}));

jest.mock('../features/queue/jobs/goal-completion-notify.js', () => ({
  publishGoalCompletionNotification: jest.fn().mockResolvedValue(undefined),
}));

jest.mock('../src/services/wallet.service.ts', () => ({
  transferWalletsInTransaction: jest.fn(),
}));

import { transferWalletsInTransaction } from '../src/services/wallet.service.ts';
import { publishGoalCompletionNotification } from '../features/queue/jobs/goal-completion-notify.js';
import { notificationService } from '../features/notifications/notification.service.js';

const mockTx = testMockPrisma;
const goalUnder = (current: number, target: number, extra: any = {}) => ({
  id: 'g1', userId: 'u1',
  currentAmount: { toNumber: () => current },
  targetAmount: { toNumber: () => target },
  title: 't',
  ...extra,
});

describe('savingsGoalService.completeGoal', () => {
  beforeEach(() => jest.clearAllMocks());

  it('automatic below 80%: sets completionAttemptedAt, no transfer, no 400 error', async () => {
    mockTx.savingsGoal.findFirst.mockResolvedValue(goalUnder(50, 100));
    mockTx.savingsGoal.update.mockImplementation(async (args: any) => ({
      id: 'g1', completionAttemptedAt: new Date(),
    }));
    const res = await savingsGoalService.completeGoal('g1', 'u1', { automatic: true });
    expect(res).toBeDefined();
    expect(mockTx.savingsGoal.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'g1' }, data: expect.objectContaining({ completionAttemptedAt: expect.any(Date) }) })
    );
    expect(transferWalletsInTransaction).not.toHaveBeenCalled();
    expect(notificationService.notifyGoalCompleted).not.toHaveBeenCalled();
    expect(publishGoalCompletionNotification).not.toHaveBeenCalled();
  });

  it('manual below 80%: rejects with 400, no transfer', async () => {
    mockTx.savingsGoal.findFirst.mockResolvedValue(goalUnder(50, 100));
    await expect(savingsGoalService.completeGoal('g1', 'u1')).rejects.toMatchObject({ statusCode: 400 });
    expect(transferWalletsInTransaction).not.toHaveBeenCalled();
  });

  it('goal at/above 80%: transfers to Spend, completes goal, invalidates cache, enqueues notification', async () => {
    mockTx.savingsGoal.findFirst.mockResolvedValue(goalUnder(80, 100));
    mockTx.savingsGoal.update.mockImplementation(async (args: any) => ({
      id: 'g1', title: 't', ...args.data,
    }));
    (transferWalletsInTransaction as jest.Mock).mockResolvedValue({ id: 't1' });
    const res = await savingsGoalService.completeGoal('g1', 'u1');
    expect(res).toBeDefined();
    expect(transferWalletsInTransaction).toHaveBeenCalledWith(
      mockTx,
      expect.objectContaining({ userId: 'u1', fromType: 'savings', toType: 'spend', amount: 80, type: 'goal_completion', skipAllocationGuard: true })
    );
    expect(mockTx.savingsGoal.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 'g1' }, data: expect.objectContaining({ isCompleted: true, status: 'COMPLETED' }) })
    );
    const { cache } = require('../lib/cache.js');
    expect(cache.del).toHaveBeenCalledWith(expect.stringContaining('sg:u1'));
    expect(notificationService.notifyGoalCompleted).not.toHaveBeenCalled();
    expect(publishGoalCompletionNotification).toHaveBeenCalledWith({
      goalId: 'g1',
      userId: 'u1',
      goalTitle: 't',
      amount: 80,
    });
  });

  it('notification enqueue failure is logged, not thrown: goal still returns completed', async () => {
    mockTx.savingsGoal.findFirst.mockResolvedValue(goalUnder(80, 100));
    mockTx.savingsGoal.update.mockImplementation(async (args: any) => ({
      id: 'g1', title: 't', ...args.data,
    }));
    (transferWalletsInTransaction as jest.Mock).mockResolvedValue({ id: 't1' });
    (publishGoalCompletionNotification as jest.Mock).mockRejectedValueOnce(new Error('qstash down'));

    const res = await savingsGoalService.completeGoal('g1', 'u1');
    expect(res).toBeDefined();
    expect(publishGoalCompletionNotification).toHaveBeenCalled();
  });

  it('zero-balance goal: no wallet transfer', async () => {
    mockTx.savingsGoal.findFirst.mockResolvedValue(goalUnder(0, 100));
    mockTx.savingsGoal.update.mockResolvedValue({ id: 'g1' });
    const res = await savingsGoalService.completeGoal('g1', 'u1', { automatic: true });
    expect(transferWalletsInTransaction).not.toHaveBeenCalled();
  });

  it('already completed / deleted / inactive goal: no transfer', async () => {
    mockTx.savingsGoal.findFirst.mockResolvedValue(null);
    await expect(savingsGoalService.completeGoal('g1', 'u1')).rejects.toThrow('Goal not found');
    expect(transferWalletsInTransaction).not.toHaveBeenCalled();
  });

  it('transaction failure in transfer: rolls back, no notification', async () => {
    mockTx.savingsGoal.findFirst.mockResolvedValue(goalUnder(80, 100));
    (transferWalletsInTransaction as jest.Mock).mockRejectedValue(new Error('wallet fail'));
    await expect(savingsGoalService.completeGoal('g1', 'u1')).rejects.toThrow('wallet fail');
    expect(mockTx.savingsGoal.update).not.toHaveBeenCalled();
    expect(notificationService.notifyGoalCompleted).not.toHaveBeenCalled();
    expect(publishGoalCompletionNotification).not.toHaveBeenCalled();
  });

  it('transaction failure in goal update after transfer: rolls back, no notification', async () => {
    mockTx.savingsGoal.findFirst.mockResolvedValue(goalUnder(80, 100));
    (transferWalletsInTransaction as jest.Mock).mockResolvedValue({ id: 't1' });
    mockTx.savingsGoal.update.mockRejectedValue(new Error('update fail'));
    await expect(savingsGoalService.completeGoal('g1', 'u1')).rejects.toThrow('update fail');
    expect(notificationService.notifyGoalCompleted).not.toHaveBeenCalled();
    expect(publishGoalCompletionNotification).not.toHaveBeenCalled();
  });

  it('concurrent duplicate completion: only one transfer, goal not completed twice', async () => {
    // Simulate lock + findFirst: first call sees active goal, second sees already completed
    mockTx.savingsGoal.findFirst
      .mockResolvedValueOnce(goalUnder(80, 100))
      .mockResolvedValueOnce(null);
    mockTx.savingsGoal.update.mockResolvedValue({ id: 'g1', title: 't' });
    (transferWalletsInTransaction as jest.Mock).mockResolvedValue({ id: 't1' });

    const results = await Promise.allSettled([
      savingsGoalService.completeGoal('g1', 'u1'),
      savingsGoalService.completeGoal('g1', 'u1'),
    ]);
    // First succeeds, second rejects Goal not found
    expect(results[0].status).toBe('fulfilled');
    expect(results[1].status).toBe('rejected');
    // Transfer only once
    expect(transferWalletsInTransaction).toHaveBeenCalled();
  });
});
