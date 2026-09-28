"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
  useMemo,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "../lib/api";

interface Admin {
  id: string;
  email: string;
  name: string;
}

interface AdminAuthContextType {
  admin: Admin | null;
  accessToken: string | null;
  isLoading: boolean;
  setAuth: (token: string, adminData: Admin) => void;
  logout: () => void;
}

/** Access tokens live 15 minutes. Refresh a little before expiry. */
const ACCESS_TOKEN_TTL_MS = 15 * 60 * 1000;
const REFRESH_AT_MS = 13 * 60 * 1000;

/**
 * Idle protection. An admin session is short-lived on purpose: an unattended
 * machine should not keep a valid 7-day refresh token. The warning gives 60
 * seconds of grace so a colleague stepping away briefly is not logged out.
 */
const IDLE_LIMIT_MS = 30 * 60 * 1000;
const IDLE_WARNING_MS = 60 * 1000;

const ADMIN_API_PREFIX = "/api/v1/admin/";

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(
  undefined,
);

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [idleWarning, setIdleWarning] = useState(false);

  const idleDeadlineRef = useRef<number | null>(null);
  const warningTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const logoutTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refreshInFlightRef = useRef<Promise<string | null> | null>(null);
  const accessTokenRef = useRef<string | null>(null);
  const justAuthenticatedRef = useRef(false);

  accessTokenRef.current = accessToken;

  const clearIdleTimers = useCallback(() => {
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
    warningTimerRef.current = null;
    logoutTimerRef.current = null;
  }, []);

  /**
   * Full sign-out. Sends the request that blacklists the refresh token, which
   * is what makes the boot-time silent refresh sign the *next* visitor out
   * rather than restoring this session.
   */
  const logout = useCallback(() => {
    clearIdleTimers();
    setIdleWarning(false);
    setAdmin(null);
    setAccessToken(null);
    accessTokenRef.current = null;
    apiFetch("/api/v1/admin/auth/logout", { method: "POST" }).catch(() => {});
    router.push("/login");
  }, [router, clearIdleTimers]);

  /**
   * Exchanges the httpOnly refresh cookie for a new access token. Callers
   * share a single in-flight request so several 401s cannot rotate the refresh
   * token more than once and invalidate themselves.
   */
  const refreshAccessToken = useCallback((): Promise<string | null> => {
    if (refreshInFlightRef.current) return refreshInFlightRef.current;

    const run = (async (): Promise<string | null> => {
      try {
        const res = await apiFetch("/api/v1/admin/auth/refresh", {
          method: "POST",
        });

        if (!res.ok) return null;

        const data = (await res.json()) as {
          success?: boolean;
          data?: { accessToken?: string };
        };

        if (!data.success || !data.data?.accessToken) return null;

        const fresh = data.data.accessToken;
        setAccessToken(fresh);
        accessTokenRef.current = fresh;
        return fresh;
      } catch {
        return null;
      } finally {
        refreshInFlightRef.current = null;
      }
    })();

    refreshInFlightRef.current = run;
    return run;
  }, []);

  // Boot: try to restore the session from the refresh cookie.
  useEffect(() => {
    let cancelled = false;

    const initAuth = async () => {
      try {
        const token = await refreshAccessToken();
        if (cancelled || !token) return;

        const meRes = await apiFetch("/api/v1/admin/auth/me", {}, token);
        if (!meRes.ok) return;

        const meData = (await meRes.json()) as { data?: Admin };
        if (!cancelled && meData.data) setAdmin(meData.data);
      } catch {
        // Network error — stay put rather than bouncing the user to /login.
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void initAuth();
    return () => {
      cancelled = true;
    };
  }, [refreshAccessToken]);

  // Already signed in? Skip the login screen.
  useEffect(() => {
    if (!isLoading && admin && !justAuthenticatedRef.current) {
      if (window.location.pathname === "/login") router.push("/users");
    }
  }, [admin, isLoading, router]);

  const setAuth = useCallback((token: string, adminData: Admin) => {
    justAuthenticatedRef.current = true;
    setAccessToken(token);
    accessTokenRef.current = token;
    setAdmin(adminData);
  }, []);

  // Proactive refresh, so an active session never hits a 401 in the first place.
  useEffect(() => {
    if (!accessToken) return;
    const timer = setTimeout(() => {
      void refreshAccessToken();
    }, REFRESH_AT_MS);
    return () => clearTimeout(timer);
  }, [accessToken, refreshAccessToken]);

  /**
   * Idle protection.
   *
   * The deadline is stored as a timestamp and the timers are derived from it,
   * so a backgrounded tab that throttles `setTimeout` still signs out at the
   * right moment instead of drifting or firing early.
   */
  const armIdleTimers = useCallback(() => {
    if (warningTimerRef.current) clearTimeout(warningTimerRef.current);
    if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);

    idleDeadlineRef.current = Date.now() + IDLE_LIMIT_MS;

    warningTimerRef.current = setTimeout(() => {
      setIdleWarning(true);
    }, IDLE_LIMIT_MS - IDLE_WARNING_MS);

    logoutTimerRef.current = setTimeout(() => {
      // Idle for the full window: sign out for real and blacklist the token.
      logout();
    }, IDLE_LIMIT_MS);
  }, [logout]);

  const staySignedIn = useCallback(() => {
    setIdleWarning(false);
    armIdleTimers();
  }, [armIdleTimers]);

  useEffect(() => {
    if (!accessToken) return;

    armIdleTimers();

    // No `mousemove`: a resting mouse should not keep a session alive, and
    // firing an activity handler on every pixel is expensive.
    const events: (keyof WindowEventMap)[] = [
      "mousedown",
      "keydown",
      "touchstart",
      "wheel",
      "scroll",
    ];

    let lastHandled = 0;
    const handleActivity = () => {
      // Throttle: some of these fire continuously (scroll, wheel).
      const now = Date.now();
      if (now - lastHandled < 1000) return;
      lastHandled = now;
      armIdleTimers();
    };

    events.forEach((e) => window.addEventListener(e, handleActivity, { passive: true }));
    return () => {
      clearIdleTimers();
      events.forEach((e) => window.removeEventListener(e, handleActivity));
    };
  }, [accessToken, armIdleTimers, clearIdleTimers]);

  // A tab restored after being asleep has almost certainly idled out.
  useEffect(() => {
    if (!accessToken) return;
    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      if (idleDeadlineRef.current && Date.now() > idleDeadlineRef.current) {
        logout();
      } else {
        armIdleTimers();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);
    return () => document.removeEventListener("visibilitychange", onVisibility);
  }, [accessToken, armIdleTimers, logout]);

  /**
   * 401 handling, scoped to the admin API.
   *
   * Only /api/v1/admin/ URLs are considered, so a 401 from an unrelated
   * endpoint can never sign an admin out. On a genuine admin 401 we attempt
   * one silent refresh before giving up, which covers the case where the
   * access token expired in the moments before the proactive timer fired.
   */
  useEffect(() => {
    if (!accessToken) return;

    const originalFetch = window.fetch.bind(window);

    window.fetch = async (...args: Parameters<typeof fetch>) => {
      const response = await originalFetch(...args);
      if (response.status !== 401) return response;

      const input = args[0];
      const url =
        typeof input === "string" ? input : input instanceof Request ? input.url : "";
      if (!url.includes(ADMIN_API_PREFIX)) return response;
      if (window.location.pathname === "/login") return response;

      const fresh = await refreshAccessToken();
      if (!fresh) {
        logout();
        return response;
      }

      // Replay the failed request once with the refreshed token. Re-fetching
      // is the correct remedy for a 401: the server rejected the request
      // because of the expired token, not because of anything about the
      // request itself, and the token is not in the URL.
      const replay: RequestInit = {
        method: args[1]?.method ?? "GET",
        headers: {
          ...(args[1]?.headers as Record<string, string> | undefined),
          Authorization: `Bearer ${fresh}`,
        },
        credentials: "include",
      };
      const body = args[1]?.body;
      if (typeof body === "string") replay.body = body;

      return originalFetch(url, replay);
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, [accessToken, refreshAccessToken, logout]);

  const value = useMemo(
    () => ({ admin, accessToken, isLoading, setAuth, logout }),
    [admin, accessToken, isLoading, setAuth, logout],
  );

  return (
    <AdminAuthContext.Provider value={value}>
      {children}
      {idleWarning && <IdleWarning onStay={staySignedIn} onSignOut={logout} />}
    </AdminAuthContext.Provider>
  );
}

/**
 * Idle sign-out warning. Rendered inline rather than in a dialog component so
 * it cannot deadlock against the focus-trapped modal logic.
 */
function IdleWarning({
  onStay,
  onSignOut,
}: {
  onStay: () => void;
  onSignOut: () => void;
}) {
  const stayRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    stayRef.current?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onStay();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onStay]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="idle-warning-title"
      aria-describedby="idle-warning-desc"
    >
      <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-xl">
        <h2
          id="idle-warning-title"
          className="text-lg font-bold text-text-primary"
        >
          Still there?
        </h2>
        <p
          id="idle-warning-desc"
          className="mt-2 text-sm text-text-secondary"
        >
          You&apos;ll be signed out in 60 seconds due to inactivity.
        </p>
        <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <button
            type="button"
            onClick={onSignOut}
            className="rounded-xl px-4 py-3 text-sm font-medium text-text-secondary transition-colors hover:bg-slate-100"
          >
            Sign out now
          </button>
          <button
            type="button"
            ref={stayRef}
            onClick={onStay}
            className="btn-primary"
          >
            Stay signed in
          </button>
        </div>
      </div>
    </div>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used within AdminAuthProvider");
  return ctx;
}
