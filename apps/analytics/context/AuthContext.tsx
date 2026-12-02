"use client";
import { createContext, useContext, useState, useEffect, useCallback, useRef, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { loginApi, logoutApi, setAccessToken, onTokenRefresh } from '../lib/api';

interface AnalyticsUser {
  id: string;
  email: string;
  name: string;
  createdAt: string;
  lastLoginAt: string | null;
}

interface AuthCtx {
  user: AnalyticsUser | null;
  accessToken: string | null;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
}

const Ctx = createContext<AuthCtx | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<AnalyticsUser | null>(null);
  const [accessToken, setAccessTokenState] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const tokenRef = useRef<string | null>(null);
  tokenRef.current = accessToken;

  // Sync with API client
  useEffect(() => {
    const unsubscribe = onTokenRefresh((newToken) => {
      setAccessTokenState(newToken);
      tokenRef.current = newToken;
    });
    return unsubscribe;
  }, []);

  // Initialize auth on mount
  useEffect(() => {
    let mounted = true;

    const initAuth = async () => {
      try {
        // First try to refresh token from cookie
        const res = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:1000'}/api/v1/analytics/auth/refresh`, {
          method: 'POST',
          credentials: 'include',
        });

        if (res.ok) {
          const data = await res.json();
          if (data?.success && data?.data?.accessToken) {
            const token = data.data.accessToken;
            setAccessToken(token);
            setAccessTokenState(token);
            tokenRef.current = token;

            // Fetch user profile
            const meRes = await fetch(`${process.env.NEXT_PUBLIC_BACKEND_URL || 'http://localhost:1000'}/api/v1/analytics/auth/me`, {
              headers: { Authorization: `Bearer ${token}` },
            });

            if (meRes.ok) {
              const meData = await meRes.json();
              if (meData?.success && meData?.data) {
                if (mounted) setUser(meData.data);
              }
            }
          }
        }
      } catch {
        // Ignore errors - user will need to log in
      } finally {
        if (mounted) setIsLoading(false);
      }
    };

    initAuth();

    return () => {
      mounted = false;
    };
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const data = await loginApi(email, password);
    if (data.success && data.data) {
      setAccessToken(data.data.accessToken);
      setAccessTokenState(data.data.accessToken);
      tokenRef.current = data.data.accessToken;
      setUser(data.data.analytics);
      router.push("/dashboard");
    } else {
      throw new Error(data.message || "Login failed");
    }
  }, [router]);

  const logout = useCallback(async () => {
    const t = tokenRef.current;
    try {
      await logoutApi(t || undefined);
    } catch {
      // Ignore logout errors
    }
    setAccessToken(null);
    setAccessTokenState(null);
    setUser(null);
    tokenRef.current = null;
    router.push("/login");
  }, [router]);

  return (
    <Ctx.Provider value={{ user, accessToken, isLoading, login, logout }}>
      {children}
    </Ctx.Provider>
  );
}

export function useAuth() {
  const c = useContext(Ctx);
  if (!c) throw new Error("useAuth outside provider");
  return c;
}