/**
 * API Client for PocketWise Analytics
 * Handles authentication, token refresh, and error handling
 */

import type { AuthResponse, RefreshResponse, MetricsApiResponse, AnalyticsUser } from '../types/analytics';

const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL;

interface ApiOptions {
  requiresAuth?: boolean;
  skipRefresh?: boolean;
}

interface ErrorResponse {
  message?: string;
  success?: boolean;
}

class ApiError extends Error {
  constructor(
    message: string,
    public status: number,
    public data?: unknown
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

let accessToken: string | null = null;
let refreshPromise: Promise<string | null> | null = null;
let refreshCallbacks: Array<(token: string | null) => void> = [];

/**
 * Set the access token (called from AuthContext)
 */
export function setAccessToken(token: string | null) {
  accessToken = token;
}

/**
 * Get current access token
 */
export function getAccessToken(): string | null {
  return accessToken;
}

/**
 * Register a callback to be notified when token refreshes
 */
export function onTokenRefresh(callback: (token: string | null) => void) {
  refreshCallbacks.push(callback);
  return () => {
    refreshCallbacks = refreshCallbacks.filter(cb => cb !== callback);
  };
}

/**
 * Notify all callbacks of new token
 */
function notifyTokenRefresh(token: string | null) {
  refreshCallbacks.forEach(cb => cb(token));
}

/**
 * Refresh access token using httpOnly cookie
 */
async function refreshAccessToken(): Promise<string | null> {
  if (refreshPromise) return refreshPromise;

  refreshPromise = (async () => {
    try {
      const res = await fetch(`${API_BASE}/api/v1/analytics/auth/refresh`, {
        method: 'POST',
        credentials: 'include',
      });

      if (!res.ok) {
        notifyTokenRefresh(null);
        return null;
      }

      const data: RefreshResponse = await res.json();
      if (data.success && data.data?.accessToken) {
        accessToken = data.data.accessToken;
        notifyTokenRefresh(accessToken);
        return accessToken;
      }

      notifyTokenRefresh(null);
      return null;
    } catch {
      notifyTokenRefresh(null);
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

/**
 * Generic fetch with auth and auto-refresh
 */
async function fetchApi<T>(
  endpoint: string,
  options: RequestInit & { apiOptions?: ApiOptions } = {}
): Promise<T> {
  const { apiOptions = {}, headers, ...fetchOptions } = options;
  const { requiresAuth = true, skipRefresh = false } = apiOptions;

  const requestHeaders: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(headers as Record<string, string>),
  };

  if (requiresAuth && accessToken) {
    requestHeaders.Authorization = `Bearer ${accessToken}`;
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...fetchOptions,
    headers: requestHeaders,
    credentials: 'include',
  });

  // Handle 401 - try to refresh token once
  if (res.status === 401 && requiresAuth && !skipRefresh) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      // Retry with new token
      requestHeaders.Authorization = `Bearer ${newToken}`;
      const retryRes = await fetch(`${API_BASE}${endpoint}`, {
        ...fetchOptions,
        headers: requestHeaders,
        credentials: 'include',
      });

      if (retryRes.ok) {
        return retryRes.json();
      }
    }
    // Refresh failed or retry failed - clear auth
    accessToken = null;
    notifyTokenRefresh(null);
    throw new ApiError('Session expired. Please log in again.', 401);
  }

  const data = await res.json().catch(() => ({})) as ErrorResponse;

  if (!res.ok) {
    const message = data.message || `Request failed with status ${res.status}`;
    throw new ApiError(message, res.status, data);
  }

  return data as T;
}

/**
 * Login with email and password
 */
export async function loginApi(email: string, password: string): Promise<AuthResponse> {
  return fetchApi<AuthResponse>('/api/v1/analytics/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    apiOptions: { requiresAuth: false },
  });
}

/**
 * Logout
 */
export async function logoutApi(refreshToken?: string): Promise<{ success: boolean; message: string }> {
  return fetchApi('/api/v1/analytics/auth/logout', {
    method: 'POST',
    body: JSON.stringify({ refreshToken: refreshToken ?? '' }),
    apiOptions: { requiresAuth: false },
  });
}

/**
 * Get current user profile
 */
export async function meApi(): Promise<{ success: boolean; message: string; data: AnalyticsUser }> {
  return fetchApi('/api/v1/analytics/auth/me');
}

/**
 * Get metrics for date range
 */
export async function getMetricsApi(from: string, to: string): Promise<MetricsApiResponse> {
  return fetchApi(`/api/v1/analytics/metrics?from=${from}&to=${to}`);
}

/**
 * Get today's metrics for overview strip
 */
export async function getTodayMetricsApi(): Promise<MetricsApiResponse> {
  const today = new Date().toISOString().split('T')[0] as string;
  return getMetricsApi(today, today);
}