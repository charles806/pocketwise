"use client";
import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
  useRef,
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
  refreshSession: () => Promise<string | null>;
}

const AdminAuthContext = createContext<AdminAuthContextType | undefined>(
  undefined,
);

const SESSION_COOKIE_NAME = "admin_session";
const INACTIVITY_LIMIT = 15 * 60 * 1000; // 15 min, matches access token expiry

function setSessionCookie() {
  const date = new Date();
  date.setTime(date.getTime() + INACTIVITY_LIMIT);
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SESSION_COOKIE_NAME}=true; path=/; expires=${date.toUTCString()}; SameSite=Lax${secure}`;
}

function clearSessionCookie() {
  document.cookie = `${SESSION_COOKIE_NAME}=; path=/; expires=Thu, 01 Jan 1970 00:00:00 GMT; SameSite=Lax`;
}

export function AdminAuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [admin, setAdmin] = useState<Admin | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const justAuthenticatedRef = useRef(false);

  const logout = useCallback(() => {
    setAdmin(null);
    setAccessToken(null);
    clearSessionCookie();
    apiFetch("/api/v1/admin/auth/logout", { method: "POST" }).catch(
      () => {},
    );
    router.push("/login");
  }, [router]);

  const inactivityRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const resetInactivityTimer = useCallback(() => {
    if (inactivityRef.current) clearTimeout(inactivityRef.current);
    inactivityRef.current = setTimeout(() => {
      logout();
    }, INACTIVITY_LIMIT);
  }, [logout]);

  const refreshSession = useCallback(async () => {
    try {
      const res = await apiFetch("/api/v1/admin/auth/refresh", {
        method: "POST",
      });

      if (res.status === 401) {
        logout();
        return null;
      }

      if (!res.ok) return null;

      const data = await res.json();

      if (data.success && data.data?.accessToken) {
        const freshToken = data.data.accessToken as string;
        setAccessToken(freshToken);
        setSessionCookie();

        const meRes = await apiFetch(
          "/api/v1/admin/auth/me",
          {},
          freshToken,
        );

        if (meRes.ok) {
          const meData = await meRes.json();
          if (meData.data) setAdmin(meData.data);
        }

        return freshToken;
      }

      logout();
      return null;
    } catch {
      return null;
    }
  }, [logout]);

  useEffect(() => {
    const initAuth = async () => {
      try {
        const res = await apiFetch("/api/v1/admin/auth/refresh", {
          method: "POST",
        });

        if (res.status === 401) {
          router.push("/login");
          setIsLoading(false);
          return;
        }

        if (!res.ok) {
          setIsLoading(false);
          return;
        }

        const data = await res.json();

        if (data.success && data.data?.accessToken) {
          setAccessToken(data.data.accessToken);
          setSessionCookie();

          const meRes = await apiFetch(
            "/api/v1/admin/auth/me",
            {},
            data.data.accessToken,
          );

          if (meRes.ok) {
            const meData = await meRes.json();
            if (meData.data) setAdmin(meData.data);
          }
        }
      } catch {
        // Network error — don't redirect, user might refresh
      } finally {
        setIsLoading(false);
      }
    };

    initAuth();
  }, [router]);

  // Auto-redirect if session recovered and on login page
  useEffect(() => {
    if (!isLoading && admin && !justAuthenticatedRef.current) {
      const path = window.location.pathname;
      if (path === "/login") {
        router.push("/users");
      }
    }
  }, [admin, isLoading, router]);

  const setAuth = useCallback((token: string, adminData: Admin) => {
    justAuthenticatedRef.current = true;
    setAccessToken(token);
    setAdmin(adminData);
    setSessionCookie();
  }, []);

  // Inactivity timer
  useEffect(() => {
    if (!accessToken) return;
    resetInactivityTimer();

    const events = ["mousedown", "keydown", "touchstart", "scroll", "mousemove"];
    const handleActivity = () => {
      setSessionCookie();
      resetInactivityTimer();
    };

    events.forEach((e) => window.addEventListener(e, handleActivity));
    return () => {
      if (inactivityRef.current) clearTimeout(inactivityRef.current);
      events.forEach((e) => window.removeEventListener(e, handleActivity));
    };
  }, [accessToken, resetInactivityTimer]);

  // 401 interceptor
  useEffect(() => {
    if (!accessToken) return;
    const originalFetch = window.fetch;

    window.fetch = async (...args) => {
      const response = await originalFetch(...args);
      if (response.status === 401) {
        const url =
          typeof args[0] === "string"
            ? args[0]
            : args[0] instanceof Request
              ? args[0].url
              : "";
        if (url.includes("/api/v1/admin/auth/refresh") || url.includes("/api/v1/admin/auth/me")) {
          return response;
        }
        const pathname = window.location.pathname;
        if (pathname !== "/login") logout();
      }
      return response;
    };

    return () => {
      window.fetch = originalFetch;
    };
  }, [accessToken, logout]);

  return (
    <AdminAuthContext.Provider
      value={{ admin, accessToken, isLoading, setAuth, logout, refreshSession }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error("useAdminAuth must be used within AdminAuthProvider");
  return ctx;
}
