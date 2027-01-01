import { Platform } from "react-native";
import { getAccessToken, getRefreshToken, setTokens } from "@/utils/secureStorage";
import type {
  Bank,
  KycStatus,
  Notification,
  Transaction,
  TransactionFilter,
  TransferResult,
  User,
  WalletData,
  WalletType,
} from "@/types";

export function getApiUrl(): string {
  const raw = process.env.EXPO_PUBLIC_API_URL;
  if (!raw) {
    throw new Error(
      "EXPO_PUBLIC_API_URL is not set. Check your .env file and restart Metro with --clear.",
    );
  }
  const hostOverride = process.env.EXPO_PUBLIC_API_HOST;
  if (hostOverride) {
    const url = new URL(raw);
    url.hostname = hostOverride;
    return url.toString().replace(/\/+$/, "");
  }
  if (Platform.OS === "android") return raw.replace("localhost", "10.0.2.2");
  return raw;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

type AuthProvider = {
  getToken: () => Promise<string | null>;
  refresh: () => Promise<string>;
  onRefreshed?: (token: string) => void;
  onRefreshFailed?: () => void;
};

let authProvider: AuthProvider | null = null;
let refreshPromise: Promise<string> | null = null;

export function configureAuth(provider: AuthProvider) {
  authProvider = provider;
}

async function withRequestDeadline<T>(
  run: (signal: AbortSignal) => Promise<T>,
  callerSignal?: AbortSignal,
  timeout = 30_000,
): Promise<T> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  const timer = setTimeout(abort, timeout);
  callerSignal?.addEventListener("abort", abort);

  try {
    return await new Promise<T>((resolve, reject) => {
      controller.signal.onabort = () => reject(
        callerSignal?.aborted
          ? new ApiError("Request cancelled", 0)
          : new ApiError("Request timed out", 408));
      if (callerSignal?.aborted) {
        abort();
        return;
      }
      run(controller.signal).then(resolve, reject);
    });
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener("abort", abort);
    controller.signal.onabort = null;
  }
}

async function doRefresh(signal: AbortSignal): Promise<string> {
  const refreshToken = await getRefreshToken();
  if (!refreshToken) throw new ApiError("No refresh token", 401);

  const res = await fetch(`${getApiUrl()}/api/v1/auth/refresh`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "X-Client-Type": "mobile",
    },
    body: JSON.stringify({ refreshToken }),
    signal,
  });

  if (!res.ok) throw new ApiError("Refresh failed", 401);

  const body = await res.json();
  if (signal.aborted) throw new ApiError("Request timed out", 408);
  const { accessToken, refreshToken: newRefresh } = body.data ?? body;
  if (!accessToken) throw new ApiError("No access token in refresh", 401);

  await setTokens(accessToken, newRefresh || refreshToken);
  if (!signal.aborted) authProvider?.onRefreshed?.(accessToken);
  return accessToken;
}

async function getValidToken(): Promise<string | null> {
  if (authProvider) return authProvider.getToken();
  return getAccessToken();
}

type RequestOptions = {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  body?: unknown;
  headers?: Record<string, string>;
  credentials?: RequestCredentials;
  signal?: AbortSignal;
  timeout?: number;
};

function request<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  return withRequestDeadline(
    (signal) => sendRequest<T>(path, options, signal),
    options.signal,
    options.timeout,
  );
}

async function sendRequest<T>(
  path: string,
  options: RequestOptions,
  signal: AbortSignal,
): Promise<T> {
  const { method = "GET", body, headers: extraHeaders, credentials } = options;
  const base = getApiUrl();
  const send = (token: string | null) => {
    if (signal.aborted) throw new ApiError("Request cancelled", 0);
    return fetch(`${base}${path}`, {
      method,
      headers: {
        "Content-Type": "application/json",
        "X-Client-Type": "mobile",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...extraHeaders,
      },
      body: body ? JSON.stringify(body) : undefined,
      credentials,
      signal,
    });
  };

  try {
    let response = await send(await getValidToken());
    if (response.status === 401 && authProvider && !signal.aborted) {
      if (!refreshPromise) {
        refreshPromise = withRequestDeadline(doRefresh).finally(() => {
          refreshPromise = null;
        });
      }
      let refreshedToken: string;
      try {
        refreshedToken = await refreshPromise;
      } catch (error) {
        if (signal.aborted || (error instanceof ApiError && error.status === 408)) {
          throw error;
        }
        authProvider.onRefreshFailed?.();
        throw new ApiError("Session expired", 401);
      }
      response = await send(refreshedToken);
    }

    if (!response.ok) {
      const errBody = await response.json().catch(() => null);
      throw new ApiError(
        errBody?.message || `Request failed with status ${response.status}`,
        response.status,
      );
    }

    if (response.status === 204) return null as T;
    const payload = await response.json();
    return (payload?.data ?? payload) as T;
  } catch (err: any) {
    if (err instanceof ApiError) throw err;
    if (err.name === "AbortError") throw new ApiError("Request timed out", 408);
    throw new ApiError(
      `Unable to reach the API at ${base}. Check that the API is running and that your device is on the same network.`,
      0,
    );
  }
}

export const api = {
  get: <T>(
    path: string,
    headers?: Record<string, string>,
    options?: Pick<RequestOptions, "signal" | "credentials">,
  ) => request<T>(path, { method: "GET", headers, ...options }),
  post: <T>(path: string, body?: unknown, headers?: Record<string, string>) =>
    request<T>(path, { method: "POST", body, headers }),
  put: <T>(path: string, body?: unknown, headers?: Record<string, string>) =>
    request<T>(path, { method: "PUT", body, headers }),
  patch: <T>(path: string, body?: unknown, headers?: Record<string, string>) =>
    request<T>(path, { method: "PATCH", body, headers }),
  delete: <T>(path: string, headers?: Record<string, string>) =>
    request<T>(path, { method: "DELETE", headers }),
};

// --- Domain-specific API modules ---

export type { ApiResponse, User, Wallet, WalletData, WalletType } from "@/types";

// ─── Auth ───────────────────────────────────────────────────

export type LoginPayload = {
  email: string;
  password: string;
};

export type SignupPayload = {
  firstName: string;
  lastName: string;
  userName: string;
  email: string;
  phoneNumber: string;
  dateOfBirth: string;
  password: string;
  confirmPassword: string;
};

export const authApi = {
  login: (data: LoginPayload) =>
    api.post<{
      user: User;
      accessToken: string;
      refreshToken: string;
      requiresPinSetup: boolean;
    }>("/api/v1/auth/login", data),

  signup: (data: SignupPayload) =>
    api.post<{
      user: User & { accessToken: string };
      refreshToken?: string;
    }>("/api/v1/auth/signup", data),

  logout: (refreshToken?: string) =>
    api.post("/api/v1/auth/logout", { refreshToken }),

  forgotPin: (phone: string) =>
    api.post<{ maskedPhone: string }>("/api/v1/auth/forgot-pin", { phone }),

  verifyPinOtp: (phone: string, otp: string) =>
    api.post<{ token: string }>("/api/v1/auth/verify-pin-otp", { phone, otp }),

  resetPin: (data: {
    phone: string;
    token: string;
    newPin: string;
    confirmPin: string;
  }) => api.post("/api/v1/auth/reset-pin", data),

  requestPinResetByEmail: (email: string) =>
    api.post<{ success: boolean }>("/api/v1/auth/forgot-pin/email", { email }),

  verifyPinEmailOtp: (email: string, otp: string) =>
    api.post<{ token: string }>("/api/v1/auth/verify-pin-email-otp", { email, otp }),

  resetPinByEmail: (data: {
    email: string;
    token: string;
    newPin: string;
    confirmPin: string;
  }) => api.post<{ success: boolean }>("/api/v1/auth/reset-pin/email", data),

  changePin: (data: {
    currentPin: string;
    newPin: string;
    confirmNewPin: string;
  }) => api.post("/api/v1/auth/change-pin", data),

  setupPin: (pin: string, confirmPin: string) =>
    api.post<{ success: boolean; message: string }>(
      "/api/v1/auth/setup-pin",
      { pin, confirmPin },
    ),

  registerFcmToken: (fcmToken: string) =>
    api.post("/api/v1/auth/fcm-token", { fcmToken }),

  refresh: (refreshToken: string) =>
    api.post<{ accessToken: string; refreshToken: string }>(
      "/api/v1/auth/refresh",
      { refreshToken },
    ),

  lookup: (type: "account" | "phone" | "username", value: string) =>
    api.get<{ id: string; firstName: string; lastName: string; userName: string }>(
      `/api/v1/auth/lookup?type=${type}&value=${encodeURIComponent(value)}`,
    ),

  getProfile: () => api.get<any>("/api/v1/auth/me"),

  updateGoal: (goal: string) =>
    api.patch("/api/v1/auth/goal", { goal }),

  updateOnboardingAddress: (data: {
    addressLine1: string;
    addressLine2?: string;
    city: string;
    state: string;
    postalCode?: string;
  }) => api.patch("/api/v1/auth/onboarding/address", data),

  completeOnboarding: () =>
    api.post("/api/v1/auth/onboarding/complete"),

  completeWalletSplit: (data: {
    spendPercent: number;
    savingsPercent: number;
    emergencyPercent: number;
    flexPercent: number;
  }) => api.post("/api/v1/wallet-split", data),
};

// ─── Wallet ─────────────────────────────────────────────────

export const walletApi = {
  getWallets: (signal?: AbortSignal) =>
    api.get<WalletData>(
      "/api/v1/wallets",
      undefined,
      { signal, credentials: "include" },
    ),

  internalTransfer: (data: {
    fromType: WalletType;
    toType: WalletType;
    amount: number;
    reason?: string;
    pin: string;
  }) => api.post<TransferResult>("/api/v1/wallets/internal-transfer", data),

  getEmergencyUnlockStatus: () =>
    api.get<{
      isUnlocked: boolean;
      reason: string;
      unlocksAt?: string;
      requestId?: string;
    }>("/api/v1/wallets/emergency-unlock/status"),

  requestEmergencyUnlock: (data: {
    walletType: string;
    reason: string;
    pin: string;
  }) => api.post("/api/v1/wallets/emergency-unlock/request", data),

  getRecentP2pRecipients: () =>
    api.get<{
      recipientUserId: string;
      recipientFirstName: string;
      recipientLastName: string;
      recipientUserName: string;
      lastSentAt: string;
    }[]>("/api/v1/wallets/recent-p2p-recipients"),
};

// ─── Transactions ───────────────────────────────────────────

export const transactionsApi = {
  list: (page: number, filter: TransactionFilter, signal?: AbortSignal) => {
    const params = new URLSearchParams({ page: String(page) });
    if (filter !== "all") params.set("type", filter);
    return api.get<{
      transactions: Transaction[];
      hasMore: boolean;
    }>(`/api/v1/transactions?${params}`, undefined, { signal });
  },

  detail: (id: string) =>
    api.get<{ transaction: any }>(`/api/v1/transactions/${id}`),
};

// ─── Goals ──────────────────────────────────────────────────

export const goalsApi = {
  list: () =>
    api.get<{ goals: any[] }>("/api/v1/goals"),

  create: (data: {
    title: string;
    targetAmount: number;
    deadline: string;
    autoContribute?: boolean;
    weeklyAmount?: number;
  }) => api.post("/api/v1/goals", data),

  contribute: (id: string, amount: number) =>
    api.post(`/api/v1/goals/${id}/contribute`, { amount }),

  complete: (id: string) =>
    api.post(`/api/v1/goals/${id}/complete`),

  update: (id: string, data: {
    title?: string;
    targetAmount?: number;
    deadline?: string;
    autoContribute?: boolean;
    weeklyAmount?: number;
  }) => api.patch(`/api/v1/goals/${id}`, data),

  delete: (id: string) =>
    api.delete(`/api/v1/goals/${id}`),
};

// ─── Notifications ──────────────────────────────────────────

export const notificationsApi = {
  list: (signal?: AbortSignal) =>
    api.get<Notification[]>("/api/v1/notifications", undefined, { signal }),

  markRead: (id: string) =>
    api.patch(`/api/v1/notifications/${id}/read`),

  markAllRead: () =>
    api.patch("/api/v1/notifications/read-all"),
};

// ─── Bank Transfers ─────────────────────────────────────────

export const transfersApi = {
  getBanks: () =>
    api.get<Bank[]>("/api/v1/transfers/bank/banks"),

  verifyAccount: (accountNumber: string, bankCode: string) =>
    api.get<{ accountName: string }>(
      `/api/v1/transfers/bank/verify-account?accountNumber=${accountNumber}&bankCode=${bankCode}`,
    ),

  sendToBank: (data: {
    bankCode: string;
    accountNumber: string;
    accountName: string;
    amount: number;
    reasonId: string;
    note?: string;
    pin: string;
  }) => api.post<TransferResult>("/api/v1/transfers/bank", data),

  sendP2p: (data: {
    receiverUserId: string;
    amount: number;
    reasonId: string;
    note?: string;
    pin: string;
  }) => api.post<{ reference: string }>("/api/v1/wallets/transfer", data),
};

// ─── KYC ────────────────────────────────────────────────────

export const kycApi = {
  getStatus: () => api.get<KycStatus>("/api/v1/kyc/status"),

  verify: (data: {
    bvn: string;
    dateOfBirth: string;
    gender: "Male" | "Female";
  }) => api.post<KycStatus | null>("/api/v1/kyc/verify", data),
};

// ─── Profile ────────────────────────────────────────────────

export const profileApi = {
  update: (data: {
    firstName?: string;
    lastName?: string;
    phone?: string;
    userName?: string;
  }) => api.patch("/api/v1/auth/profile", data),

  uploadAvatar: (image: string) =>
    api.post<{ profilePicture: string }>("/api/v1/auth/upload-avatar", { image }),

  changePassword: (data: {
    currentPassword: string;
    newPassword: string;
    confirmNewPassword: string;
  }) => api.post("/api/v1/auth/change-password", data),
};

export { getRefreshToken, clearTokens } from "@/utils/secureStorage";
