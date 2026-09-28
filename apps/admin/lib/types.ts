export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface Pagination {
  page: number;
  limit: number;
  totalCount: number;
  totalPages: number;
}

// ── Account actions ─────────────────────────────────────────────────────────

/** Mirrors FREEZE_REASONS in apps/api/src/validators/admin-account.validator.ts */
export const FREEZE_REASONS = [
  "FRAUD",
  "SUSPICIOUS_ACTIVITY",
  "REQUEST_OF_REGULATORY_AUTHORITY",
  "USER_REQUEST",
  "OTHER",
] as const;

export type FreezeReason = (typeof FREEZE_REASONS)[number];

export const FREEZE_REASON_LABELS: Record<FreezeReason, string> = {
  FRAUD: "Fraud",
  SUSPICIOUS_ACTIVITY: "Suspicious activity",
  REQUEST_OF_REGULATORY_AUTHORITY: "Regulatory request",
  USER_REQUEST: "User request",
  OTHER: "Other",
};

// ── Users ────────────────────────────────────────────────────────────────────

export interface UserListItem {
  id: string;
  firstName: string;
  lastName: string;
  userName: string;
  email: string;
  phone: string;
  accountNumber: string;
  kycTier: number;
  isFrozen: boolean;
  createdAt: string;
}

export interface UserListResponse {
  users: UserListItem[];
  pagination: Pagination;
}

export interface UserDetail {
  id: string;
  firstName: string;
  lastName: string;
  userName: string;
  email: string;
  phone: string;
  accountNumber: string;
  kycTier: number;
  isFrozen: boolean;
  createdAt: string;
  /** Provider account id. null when the user has no linked deposit account. */
  baasAccountId: string | null;
  addressLine1: string | null;
  addressLine2: string | null;
  city: string | null;
  state: string | null;
  postalCode: string | null;
  country: string | null;
  bankName: string | null;
  accountName: string | null;
}

export interface WalletBalance {
  type: string;
  balance: number;
}

export interface KycRecord {
  tier: number;
  bvnHash: string | null;
  ninHash: string | null;
  verifiedAt: string | null;
  createdAt: string;
}

export interface AuditLogEntry {
  action: string;
  createdAt: string;
  metadata: Record<string, unknown> | null;
  adminUser: {
    name: string;
    email: string;
  };
}

export interface UserDetailResponse {
  user: UserDetail;
  wallets: WalletBalance[];
  kycRecords: KycRecord[];
  recentTransactions: TransactionListItem[];
  auditLogs: AuditLogEntry[];
}

// ── Transactions ─────────────────────────────────────────────────────────────

export type TransactionType =
  | "deposit"
  | "withdrawal"
  | "transfer"
  | "split_credit"
  | "fee"
  | "referral_credit"
  | "goal_completion"
  | "internal_transfer"
  | "promo_credit";

export type TransactionStatus = "pending" | "success" | "failed";

export interface TransactionListItem {
  id: string;
  type: string;
  amount: number;
  status: string;
  reason: string | null;
  reference: string;
  createdAt: string;
  user: {
    id: string;
    email: string;
    userName: string;
  };
}

export interface TransactionSummary {
  totalAmount: number;
  successCount: number;
  failedCount: number;
  pendingCount: number;
}

export interface TransactionListResponse {
  transactions: TransactionListItem[];
  pagination: Pagination;
  summary: TransactionSummary;
}

// ── Revenue ──────────────────────────────────────────────────────────────────

export interface RevenueTrendPoint {
  period: string;
  totalFees: number;
  txCount: number;
}

export interface RevenueSummaryResponse {
  trend: RevenueTrendPoint[];
  summary: {
    totalFees: number;
    totalTxCount: number;
  };
  /** Total held in the REVENUE account, in naira. null when unavailable. */
  liveBalance: number | null;
  liveBalanceError: string | null;
  /**
   * liveBalance minus settled fees, in naira. The two are not expected to be
   * equal: settled fees are a lower bound, the account total includes anything
   * not yet allocated.
   */
  unexplained: number | null;
  reconciled: boolean;
}

// ── KYC ──────────────────────────────────────────────────────────────────────

export type KycStatus = "verified" | "submitted" | "not_started";

export interface KycUser {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
  userName: string;
  kycTier: number;
  isFrozen: boolean;
  createdAt: string;
  kycRecords: KycRecord[];
  kycStatus: KycStatus;
}

export interface KycListResponse {
  users: KycUser[];
  pagination: Pagination;
}

// ── Waitlist ─────────────────────────────────────────────────────────────────

export interface WaitlistEntry {
  id: string;
  email: string;
  isEligibleForBonus: boolean;
  createdAt: string;
}

export interface WaitlistListResponse {
  entries: WaitlistEntry[];
  pagination: Pagination;
}
