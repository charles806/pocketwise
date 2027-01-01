export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
}

export type WalletType = "spend" | "savings" | "emergency" | "flex";

export interface User {
  id: string;
  firstName?: string | null;
  lastName?: string | null;
  userName?: string | null;
  email: string;
  phone?: string | null;
  dateOfBirth?: string | null;
  kycTier?: number;
  isSimulationMode?: boolean;
  onboardingComplete?: boolean;
  primaryGoal?: string | null;
  createdAt?: string;
  profilePicture?: string | null;
  requiresPinSetup?: boolean;
  addressLine1?: string | null;
  addressLine2?: string | null;
  city?: string | null;
  state?: string | null;
  postalCode?: string | null;
  country?: string | null;
  accountNumber?: string | null;
  bankName?: string | null;
  accountName?: string | null;
  showAccountModal?: boolean;
  transferPin?: null;
}

export interface Wallet {
  id: string;
  type: WalletType;
  balance: number;
}

export interface WalletData {
  totalBalance: number;
  wallets: Wallet[];
  splitConfig?: WalletSplitConfig | null;
}

export interface WalletSplitConfig {
  id: string;
  userId: string;
  spendPercent: number;
  savingsPercent: number;
  emergencyPercent: number;
  flexPercent: number;
}

export type TransactionDirection = "sent" | "received" | "deposit";
export type TransactionFilter = "all" | "sent" | "received" | "deposit";

export interface Transaction {
  id: string;
  type: string;
  direction: TransactionDirection;
  amount: number;
  reason: string | null;
  reasonId: string | null;
  note: string | null;
  status: string;
  createdAt: string;
  counterpartyName: string | null;
}

export type GoalStatus = "ACTIVE" | "COMPLETED" | "PAUSED";

export interface Goal {
  id: string;
  title: string;
  targetAmount: number | string;
  currentAmount: number | string;
  deadline: string | null;
  status: string;
  isCompleted: boolean;
  daysRemaining: number | null;
  progress: number;
  autoContribute: boolean;
  weeklyAmount: number | string | null;
  createdAt?: string;
}

export type NotificationCategory =
  | "GOAL"
  | "TRANSACTION"
  | "SYSTEM"
  | "SECURITY"
  | "PROMOTION";

export interface Notification {
  id: string;
  title: string;
  message: string;
  category: string;
  isRead: boolean;
  createdAt: string;
}

export interface Bank {
  bankCode: string;
  bankName: string;
}

export interface RecentBankRecipient {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  lastSentAt: string;
}

export interface RecentP2pRecipient {
  recipientUserId: string;
  recipientFirstName: string;
  recipientLastName: string;
  recipientUserName: string;
  lastSentAt: string;
}

export interface Recipient {
  id: string;
  firstName: string;
  lastName: string;
  userName: string;
}

export interface TransferResult {
  reference: string;
  amount: number;
  fee?: number;
  totalDeduction?: number;
  newBalance?: number;
  bankName?: string;
  accountName?: string;
  accountNumber?: string;
  receiverUserId?: string;
  fromWalletBalance?: number;
  toWalletBalance?: number;
}

export interface EmergencyUnlockStatus {
  isUnlocked: boolean;
  reason: string;
  unlocksAt?: string;
  requestId?: string;
}

export interface KycStatus {
  kycTier: number;
  accountNumber: string | null;
  bankName: string | null;
  accountName: string | null;
  showAccountModal: boolean;
  verificationStatus: "not_started" | "pending" | "verified";
}