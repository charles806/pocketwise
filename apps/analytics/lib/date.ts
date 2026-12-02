/**
 * Date formatting utilities for PocketWise Analytics
 */

import { format, subDays, startOfDay, endOfDay, isAfter, parseISO } from 'date-fns';

export const DATE_FORMAT = 'yyyy-MM-dd';
export const DISPLAY_DATE_FORMAT = 'MMM d, yyyy';
export const CHART_DATE_FORMAT = 'MMM d';

/**
 * Format date as YYYY-MM-DD for API queries
 */
export function fmtDate(date: Date): string {
  return format(date, DATE_FORMAT);
}

/**
 * Format date for display (e.g., "Jan 15, 2024")
 */
export function fmtDisplayDate(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, DISPLAY_DATE_FORMAT);
}

/**
 * Format date for chart axes (e.g., "Jan 15")
 */
export function fmtChartDate(date: Date | string): string {
  const d = typeof date === 'string' ? parseISO(date) : date;
  return format(d, CHART_DATE_FORMAT);
}

/**
 * Get today's date as YYYY-MM-DD
 */
export function getToday(): string {
  return fmtDate(new Date());
}

/**
 * Get date N days ago as YYYY-MM-DD
 */
export function getDaysAgo(days: number): string {
  return fmtDate(subDays(new Date(), days));
}

/**
 * Preset date ranges
 */
export const DATE_PRESETS = {
  today: { from: getToday(), to: getToday(), label: 'Today' },
  '7d': { from: getDaysAgo(6), to: getToday(), label: 'Last 7 days' },
  '30d': { from: getDaysAgo(29), to: getToday(), label: 'Last 30 days' },
  '90d': { from: getDaysAgo(89), to: getToday(), label: 'Last 90 days' },
} as const;

export type DatePresetKey = keyof typeof DATE_PRESETS;

export type DateRangePreset = DatePresetKey | 'custom';

export interface DateRange {
  from: string;
  to: string;
  preset: DateRangePreset;
}

/**
 * Get date range for a preset
 */
export function getDateRange(preset: DatePresetKey): { from: string; to: string } {
  const range = DATE_PRESETS[preset];
  return { from: range.from, to: range.to };
}

/**
 * Validate that from <= to
 */
export function isValidDateRange(from: string, to: string): boolean {
  const fromDate = parseISO(from);
  const toDate = parseISO(to);
  return !isAfter(fromDate, toDate);
}

/**
 * Parse date string safely
 */
export function parseDateSafe(dateStr: string): Date | null {
  try {
    return parseISO(dateStr);
  } catch {
    return null;
  }
}

/**
 * Get start of day in UTC
 */
export function getStartOfDay(date: Date): Date {
  return startOfDay(date);
}

/**
 * Get end of day in UTC
 */
export function getEndOfDay(date: Date): Date {
  return endOfDay(date);
}

/**
 * Generate array of dates between from and to (inclusive)
 */
export function getDateRangeArray(from: string, to: string): string[] {
  const dates: string[] = [];
  const start = parseISO(from);
  const end = parseISO(to);
  let current = start;

  while (!isAfter(current, end)) {
    dates.push(fmtDate(current));
    current = new Date(current.getTime() + 24 * 60 * 60 * 1000);
  }

  return dates;
}