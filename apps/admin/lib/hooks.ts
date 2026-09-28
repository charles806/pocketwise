"use client";

import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAdminAuth } from "../context/AdminAuthContext";
import { apiFetch, apiJson } from "./api";
import type {
  ApiResponse,
  FreezeReason,
  UserListResponse,
  UserDetailResponse,
  TransactionListResponse,
  RevenueSummaryResponse,
  KycListResponse,
  WaitlistListResponse,
} from "./types";

// ── Query helpers ────────────────────────────────────────────────────────────

function useFetchJson() {
  const { accessToken } = useAdminAuth();

  // `apiJson` throws an ApiError carrying the server's own message and status.
  // The previous helper discarded both, so a rejected request surfaced as
  // "Request failed: 400" and a 5xx as "Request failed: 500" — neither of
  // which tells an admin anything actionable.
  return async function fetchJson<T>(path: string): Promise<T> {
    return apiJson<T>(path, {}, accessToken);
  };
}

function qs(params: Record<string, string | number | boolean | undefined>): string {
  const entries = Object.entries(params).filter(
    ([, v]) => v !== undefined && v !== "" && v !== null,
  );
  if (entries.length === 0) return "";
  return "?" + new URLSearchParams(entries.map(([k, v]) => [k, String(v)])).toString();
}

// ── Users ────────────────────────────────────────────────────────────────────

export interface UsersQuery {
  page?: number;
  limit?: number;
  q?: string;
  kycTier?: number;
  isFrozen?: boolean;
  createdFrom?: string;
  createdTo?: string;
}

export function useUsers(query: UsersQuery) {
  const fetchJson = useFetchJson();
  const q = qs({ page: 1, limit: 25, ...query });
  return useQuery({
    queryKey: ["admin", "users", query],
    queryFn: () => fetchJson<UserListResponse>(`/api/v1/admin/users${q}`),
    placeholderData: (prev) => prev,
  });
}

export function useUserDetail(id: string) {
  const fetchJson = useFetchJson();
  return useQuery({
    queryKey: ["admin", "user", id],
    queryFn: () => fetchJson<UserDetailResponse>(`/api/v1/admin/users/${id}`),
    enabled: !!id,
  });
}

// ── Transactions ─────────────────────────────────────────────────────────────

export interface TransactionsQuery {
  page?: number;
  limit?: number;
  q?: string;
  userId?: string;
  type?: string;
  status?: string;
  from?: string;
  to?: string;
  minAmount?: number;
  maxAmount?: number;
}

export function useTransactions(query: TransactionsQuery) {
  const fetchJson = useFetchJson();
  const q = qs({ page: 1, limit: 25, ...query });
  return useQuery({
    queryKey: ["admin", "transactions", query],
    queryFn: () =>
      fetchJson<TransactionListResponse>(`/api/v1/admin/transactions${q}`),
    placeholderData: (prev) => prev,
  });
}

// ── Revenue ──────────────────────────────────────────────────────────────────

export interface RevenueQuery {
  groupBy?: "day" | "week" | "month";
  from?: string;
  to?: string;
}

export function useRevenueSummary(query: RevenueQuery) {
  const fetchJson = useFetchJson();
  const q = qs({ groupBy: "day", ...query });
  return useQuery({
    queryKey: ["admin", "revenue", query],
    queryFn: () =>
      fetchJson<RevenueSummaryResponse>(`/api/v1/admin/revenue/summary${q}`),
  });
}

// ── KYC ──────────────────────────────────────────────────────────────────────

export interface KycQuery {
  page?: number;
  limit?: number;
  q?: string;
  tier?: number;
  status?: string;
}

export function useKycUsers(query: KycQuery) {
  const fetchJson = useFetchJson();
  const q = qs({ page: 1, limit: 25, ...query });
  return useQuery({
    queryKey: ["admin", "kyc", query],
    queryFn: () => fetchJson<KycListResponse>(`/api/v1/admin/kyc${q}`),
    placeholderData: (prev) => prev,
  });
}

// ── Waitlist ─────────────────────────────────────────────────────────────────

export interface WaitlistQuery {
  page?: number;
  limit?: number;
  q?: string;
  isEligibleForBonus?: boolean;
}

export function useWaitlist(query: WaitlistQuery) {
  const fetchJson = useFetchJson();
  const q = qs({ page: 1, limit: 25, ...query });
  return useQuery({
    queryKey: ["admin", "waitlist", query],
    queryFn: () =>
      fetchJson<WaitlistListResponse>(`/api/v1/admin/waitlist${q}`),
    placeholderData: (prev) => prev,
  });
}

// ── Mutations ────────────────────────────────────────────────────────────────

/**
 * Both account mutations address the user by their internal UUID. The API
 * resolves the provider's account id itself, so the panel never has to know
 * about it and the two identifiers cannot drift apart.
 */

export interface FreezeInput {
  userId: string;
  freezeReason: FreezeReason;
  freezeDescription: string;
}

export function useFreezeAccount() {
  const qc = useQueryClient();
  const { accessToken } = useAdminAuth();
  return useMutation({
    mutationFn: async ({ userId, freezeReason, freezeDescription }: FreezeInput) => {
      const res = await apiFetch(
        `/api/v1/admin/accounts/${userId}/freeze`,
        {
          method: "POST",
          body: JSON.stringify({ freezeReason, freezeDescription }),
        },
        accessToken,
      );
      const body = await res.json();
      if (!res.ok || !body.success) throw new Error(body.message);
      return body.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
      qc.invalidateQueries({ queryKey: ["admin", "kyc"] });
      qc.invalidateQueries({ queryKey: ["admin", "user"] });
    },
  });
}

export interface UnfreezeInput {
  userId: string;
  unfreezeReason?: string;
}

export function useUnfreezeAccount() {
  const qc = useQueryClient();
  const { accessToken } = useAdminAuth();
  return useMutation({
    mutationFn: async ({ userId, unfreezeReason }: UnfreezeInput) => {
      const res = await apiFetch(
        `/api/v1/admin/accounts/${userId}/unfreeze`,
        {
          method: "POST",
          body: JSON.stringify(
            unfreezeReason ? { unfreezeReason } : {},
          ),
        },
        accessToken,
      );
      const body = await res.json();
      if (!res.ok || !body.success) throw new Error(body.message);
      return body.data;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["admin", "users"] });
      qc.invalidateQueries({ queryKey: ["admin", "kyc"] });
      qc.invalidateQueries({ queryKey: ["admin", "user"] });
    },
  });
}
