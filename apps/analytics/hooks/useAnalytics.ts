/**
 * TanStack Query hooks for PocketWise Analytics data fetching
 */

import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getTodayMetricsApi, getMetricsApi } from '../lib/api';
import type { DailyMetricsSnapshot } from '../types/analytics';
import { fmtDate } from '../lib/date';

// Query keys
export const analyticsKeys = {
  all: ['analytics'] as const,
  today: () => [...analyticsKeys.all, 'today'] as const,
  range: (from: string, to: string) => [...analyticsKeys.all, 'range', from, to] as const,
};

/**
 * Hook to fetch today's metrics for overview strip
 */
export function useTodayMetrics() {
  return useQuery({
    queryKey: analyticsKeys.today(),
    queryFn: async () => {
      const response = await getTodayMetricsApi();
      if (!response.success || !response.data?.snapshots?.length) {
        return null;
      }
      return response.data.snapshots[0] as DailyMetricsSnapshot;
    },
    staleTime: 5 * 60 * 1000, // 5 minutes
    gcTime: 10 * 60 * 1000, // 10 minutes
    retry: 1,
  });
}

/**
 * Hook to fetch metrics for a date range
 */
export function useMetricsRange(from: string, to: string, enabled = true) {
  return useQuery({
    queryKey: analyticsKeys.range(from, to),
    queryFn: async () => {
      const response = await getMetricsApi(from, to);
      if (!response.success) {
        throw new Error(response.message || 'Failed to fetch metrics');
      }
      return response.data.snapshots as DailyMetricsSnapshot[];
    },
    enabled: enabled && !!from && !!to,
    staleTime: 5 * 60 * 1000,
    gcTime: 10 * 60 * 1000,
    retry: 1,
  });
}

/**
 * Hook to get latest snapshot from range
 */
export function useLatestSnapshot(from: string, to: string) {
  const { data: snapshots, ...rest } = useMetricsRange(from, to);
  const latest = snapshots?.[snapshots.length - 1] ?? null;
  return { data: latest, snapshots, ...rest };
}

/**
 * Hook to prefetch metrics (for navigation)
 */
export function usePrefetchMetrics() {
  const queryClient = useQueryClient();

  return (from: string, to: string) => {
    queryClient.prefetchQuery({
      queryKey: analyticsKeys.range(from, to),
      queryFn: async () => {
        const response = await getMetricsApi(from, to);
        if (!response.success) throw new Error(response.message);
        return response.data.snapshots;
      },
      staleTime: 5 * 60 * 1000,
    });
  };
}

/**
 * Transform snapshots for line charts
 */
export function transformForLineChart(
  snapshots: DailyMetricsSnapshot[],
  valueKey: keyof DailyMetricsSnapshot
): Array<{ date: string; value: number }> {
  return snapshots.map(s => ({
    date: fmtDate(new Date(s.date)).replace(/(\d{4})-(\d{2})-(\d{2})/, '$2/$3'), // MM/dd for display
    value: typeof s[valueKey] === 'string' ? parseFloat(s[valueKey] as string) : (s[valueKey] as number),
  }));
}

/**
 * Transform snapshots for bar charts
 */
export function transformForBarChart(
  snapshots: DailyMetricsSnapshot[],
  valueKey: keyof DailyMetricsSnapshot
): Array<{ label: string; value: number }> {
  return snapshots.map(s => ({
    label: fmtDate(new Date(s.date)).replace(/(\d{4})-(\d{2})-(\d{2})/, '$2/$3'),
    value: typeof s[valueKey] === 'string' ? parseFloat(s[valueKey] as string) : (s[valueKey] as number),
  }));
}

/**
 * Get KYC distribution for horizontal bar chart
 */
export function getKycDistribution(snapshot: DailyMetricsSnapshot): Array<{ tier: string; value: number; color: string }> {
  return [
    { tier: 'Tier 0', value: snapshot.kycTier0Users, color: '#94a3b8' },
    { tier: 'Tier 1', value: snapshot.kycTier1Users, color: '#64748b' },
    { tier: 'Tier 2', value: snapshot.kycTier2Users, color: '#4f46e5' },
    { tier: 'Tier 3', value: snapshot.kycTier3Users, color: '#4338ca' },
  ];
}

/**
 * Get wallet balances for donut/bar chart
 */
export function getWalletBalances(snapshot: DailyMetricsSnapshot): Array<{ name: string; value: number; color: string }> {
  return [
    { name: 'Spend', value: snapshot.totalSpendBalance, color: '#4f46e5' },
    { name: 'Savings', value: snapshot.totalSavingsBalance, color: '#10b981' },
    { name: 'Emergency', value: snapshot.totalEmergencyBalance, color: '#f43f5e' },
    { name: 'Flex', value: snapshot.totalFlexBalance, color: '#f59e0b' },
  ];
}

/**
 * Get transaction volumes by type for stacked bar chart
 */
export function getTransactionVolumes(snapshot: DailyMetricsSnapshot): Array<{ type: string; volume: number; count: number; color: string }> {
  return [
    { type: 'Deposit', volume: snapshot.depositVolume, count: snapshot.depositCount, color: '#4f46e5' },
    { type: 'Transfer', volume: snapshot.transferVolume, count: snapshot.transferCount, color: '#10b981' },
    { type: 'P2P', volume: snapshot.p2pVolume, count: snapshot.p2pCount, color: '#f59e0b' },
    { type: 'Other', volume: snapshot.otherVolume, count: snapshot.otherCount, color: '#f43f5e' },
  ];
}

/**
 * Get savings goals status for donut chart
 */
export function getGoalsStatus(snapshot: DailyMetricsSnapshot): Array<{ name: string; value: number; color: string }> {
  return [
    { name: 'Active', value: snapshot.activeGoals, color: '#4f46e5' },
    { name: 'Paused', value: snapshot.pausedGoals, color: '#f59e0b' },
    { name: 'Completed', value: snapshot.completedGoals, color: '#10b981' },
  ];
}