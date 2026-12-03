/**
 * PocketWise Analytics Type Definitions
 * Matches the DailyMetricsSnapshot Prisma model and API responses
 */

export interface DailyMetricsSnapshot {
  id: string;
  date: string; // ISO date string

  // Daily activity
  newSignups: number;
  successfulTransactionCount: number;
  successfulTransactionVolume: number;
  newWaitlistSignups: number;
  conversionRate: number;

  // Cumulative metrics
  totalUsers: number;
  waitlistSize: number;
  onboardingCompleteUsers: number;
  onboardingIncompleteUsers: number;

  // KYC distribution
  kycTier0Users: number;
  kycTier1Users: number;
  kycTier2Users: number;
  kycTier3Users: number;
  kycCompletedUsers: number;
  enhancedKycUsers: number;

  // Savings goals
  activeGoals: number;
  pausedGoals: number;
  completedGoals: number;
  stalledGoals30d: number | null;

  // Fee revenue
  feeRevenue: number | null;

  // Transaction volumes by type
  depositVolume: number;
  depositCount: number;
  transferVolume: number;
  transferCount: number;
  p2pVolume: number;
  p2pCount: number;
  otherVolume: number;
  otherCount: number;

  // Wallet balances
  totalSpendBalance: number;
  totalSavingsBalance: number;
  totalEmergencyBalance: number;
  totalFlexBalance: number;

  createdAt: string;
  updatedAt: string;
}

export interface MetricsApiResponse {
  success: boolean;
  message: string;
  data: {
    snapshots: DailyMetricsSnapshot[];
  };
}

export interface AnalyticsUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  lastLoginAt: string | null;
}

export interface AuthResponse {
  success: boolean;
  message: string;
  data: {
    accessToken: string;
    analytics: AnalyticsUser;
    refreshToken?: string; // Only for mobile clients
  };
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface RefreshResponse {
  success: boolean;
  message: string;
  data: {
    accessToken: string;
    refreshToken?: string;
  };
}

export interface LogoutRequest {
  refreshToken?: string;
}

export interface LogoutResponse {
  success: boolean;
  message: string;
}

// Chart data types
export interface LineChartDataPoint {
  date: string;
  value: number;
  [key: string]: string | number;
}

export interface BarChartDataPoint {
  label: string;
  value: number;
  color?: string;
  [key: string]: string | number | undefined;
}

export interface DonutChartDataPoint {
  name: string;
  value: number;
  color: string;
}

export interface AreaChartDataPoint {
  date: string;
  [key: string]: string | number;
}

// Date range types
export type DateRangePreset = 'today' | '7d' | '30d' | '90d' | 'custom';

export interface DateRange {
  from: string; // YYYY-MM-DD
  to: string;   // YYYY-MM-DD
  preset: DateRangePreset;
}

export interface SectionData {
  section: string;
  stats: StatCardData[];
  charts: ChartData[];
}

export interface StatCardData {
  label: string;
  value: string | number;
  color?: string;
  icon?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
}

export interface ChartData {
  title: string;
  type: 'line' | 'bar' | 'area' | 'donut' | 'funnel';
  data: LineChartDataPoint[] | BarChartDataPoint[] | DonutChartDataPoint[] | AreaChartDataPoint[];
  config?: ChartConfig;
}

export interface ChartConfig {
  xKey?: string;
  yKeys?: string[];
  colors?: string[];
  showGrid?: boolean;
  showTooltip?: boolean;
  height?: number;
}

// Section identifiers
export type AnalyticsSection =
  | 'users-onboarding'
  | 'transactions-revenue'
  | 'savings-goals'
  | 'wallets'
  | 'waitlist-kyc';

export const SECTION_LABELS: Record<AnalyticsSection, string> = {
  'users-onboarding': 'Users & Onboarding',
  'transactions-revenue': 'Transactions & Revenue',
  'savings-goals': 'Savings Goals',
  'wallets': 'Wallets',
  'waitlist-kyc': 'Waitlist & KYC',
};

export const SECTION_ORDER: AnalyticsSection[] = [
  'users-onboarding',
  'transactions-revenue',
  'savings-goals',
  'wallets',
  'waitlist-kyc',
];

// Wallet colors from design system
export const WALLET_COLORS = {
  spend: '#4f46e5',
  savings: '#10b981',
  emergency: '#f43f5e',
  flex: '#f59e0b',
} as const;

export const CHART_COLORS = {
  primary: '#4f46e5',
  primaryLight: '#818cf8',
  savings: '#10b981',
  emergency: '#f43f5e',
  flex: '#f59e0b',
  slate: '#64748b',
  slateLight: '#cbd5e1',
} as const;