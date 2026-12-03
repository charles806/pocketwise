/**
 * Number and currency formatting utilities for PocketWise Analytics
 */

/**
 * Format number with commas (e.g., 1,234,567)
 */
export function fmtNumber(num: number | string): string {
  const n = typeof num === 'string' ? parseFloat(num) : num;
  if (isNaN(n)) return '—';
  return n.toLocaleString();
}

/**
 * Format compact number (e.g., 1.2K, 1.5M)
 */
export function fmtCompactNumber(num: number | string): string {
  const n = typeof num === 'string' ? parseFloat(num) : num;
  if (isNaN(n)) return '—';

  if (n >= 1_000_000) {
    return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  }
  if (n >= 1_000) {
    return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  }
  return n.toLocaleString();
}

/**
 * Format currency in NGN (e.g., ₦1,234,567)
 */
export function fmtCurrency(num: number | string): string {
  const n = typeof num === 'string' ? parseFloat(num) : num;
  if (isNaN(n)) return '₦—';
  return `₦${n.toLocaleString(undefined, { minimumFractionDigits: 0, maximumFractionDigits: 0 })}`;
}

/**
 * Format compact currency (e.g., ₦1.2M)
 */
export function fmtCompactCurrency(num: number | string): string {
  const n = typeof num === 'string' ? parseFloat(num) : num;
  if (isNaN(n)) return '₦—';

  if (n >= 1_000_000) {
    return `₦${(n / 1_000_000).toFixed(1).replace(/\.0$/, '')}M`;
  }
  if (n >= 1_000) {
    return `₦${(n / 1_000).toFixed(1).replace(/\.0$/, '')}K`;
  }
  return `₦${n.toLocaleString()}`;
}

/**
 * Format percentage (e.g., 4.5%)
 */
export function fmtPercent(num: number | string, decimals = 1): string {
  const n = typeof num === 'string' ? parseFloat(num) : num;
  if (isNaN(n)) return '—%';
  return `${(n * 100).toFixed(decimals)}%`;
}

/**
 * Format rate (e.g., 4.50%)
 */
export function fmtRate(num: number | string, decimals = 2): string {
  const n = typeof num === 'string' ? parseFloat(num) : num;
  if (isNaN(n)) return '—%';
  return `${(n * 100).toFixed(decimals)}%`;
}

/**
 * Format large numbers for chart axes (K, M suffixes)
 */
export function fmtChartNumber(num: number): string {
  if (num >= 1_000_000) {
    return (num / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  }
  if (num >= 1_000) {
    return (num / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  }
  return num.toString();
}

/**
 * Get trend indicator
 */
export function getTrend(current: number, previous: number): { value: number; isPositive: boolean } | null {
  if (previous === 0) return null;
  const change = ((current - previous) / previous) * 100;
  return {
    value: Math.abs(Math.round(change * 10) / 10),
    isPositive: change >= 0,
  };
}

/**
 * Format wallet balance with color indicator
 */
export function fmtWalletBalance(balance: number | string): string {
  return fmtCompactCurrency(balance);
}

import { DailyMetricsSnapshot } from '../types/analytics';

/**
 * Get goals status distribution for donut chart
 */
export function getGoalsStatus(snapshot: DailyMetricsSnapshot): { name: string; value: number; color: string }[] {
  const active = snapshot.activeGoals || 0;
  const paused = snapshot.pausedGoals || 0;
  const completed = snapshot.completedGoals || 0;

  return [
    { name: 'Active', value: active, color: '#4f46e5' },
    { name: 'Paused', value: paused, color: '#f59e0b' },
    { name: 'Completed', value: completed, color: '#10b981' },
  ].filter((d) => d.value > 0);
}

/**
 * Get KYC tier distribution for bar chart
 */
export function getKycDistribution(snapshot: DailyMetricsSnapshot): { name: string; value: number; color: string }[] {
  return [
    { name: 'Tier 0 (No KYC)', value: snapshot.kycTier0Users || 0, color: '#94a3b8' },
    { name: 'Tier 1 (Basic)', value: snapshot.kycTier1Users || 0, color: '#4f46e5' },
    { name: 'Tier 2 (Verified)', value: snapshot.kycTier2Users || 0, color: '#10b981' },
    { name: 'Tier 3 (Enhanced)', value: snapshot.kycTier3Users || 0, color: '#f59e0b' },
  ].filter((d) => d.value > 0);
}

/**
 * Get transaction volumes by type for bar chart
 */
export function getTransactionVolumes(snapshot: DailyMetricsSnapshot): { type: string; volume: number; count: number; color: string }[] {
  return [
    { type: 'Deposit', volume: snapshot.depositVolume || 0, count: snapshot.depositCount || 0, color: '#4f46e5' },
    { type: 'Transfer', volume: snapshot.transferVolume || 0, count: snapshot.transferCount || 0, color: '#10b981' },
    { type: 'P2P', volume: snapshot.p2pVolume || 0, count: snapshot.p2pCount || 0, color: '#f59e0b' },
    { type: 'Other', volume: snapshot.otherVolume || 0, count: snapshot.otherCount || 0, color: '#94a3b8' },
  ].filter((d) => d.volume > 0);
}

/**
 * Get wallet balances for donut chart
 */
export function getWalletBalances(snapshot: DailyMetricsSnapshot): { name: string; value: number; color: string }[] {
  return [
    { name: 'Spend', value: snapshot.totalSpendBalance || 0, color: '#4f46e5' },
    { name: 'Savings', value: snapshot.totalSavingsBalance || 0, color: '#10b981' },
    { name: 'Emergency', value: snapshot.totalEmergencyBalance || 0, color: '#f43f5e' },
    { name: 'Flex', value: snapshot.totalFlexBalance || 0, color: '#f59e0b' },
  ].filter((d) => d.value > 0);
}