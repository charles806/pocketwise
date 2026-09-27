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
  liveBalance: number | null;
  liveBalanceError: string | null;
  delta: number | null;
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
