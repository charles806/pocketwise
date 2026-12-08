import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  useRef,
  type ReactNode,
} from "react";
import { useRouter } from "expo-router";
import { AppState, type AppStateStatus } from "react-native";
import { configureAuth, authApi } from "@/services/api";
import {
  getRefreshToken,
  setTokens,
  clearTokens,
  secureStorage,
} from "@/utils/secureStorage";
import type { User } from "@/types";
import { refreshSession as refreshSessionWithProfile } from "@/utils/sessionRefresh";

const INACTIVITY_LIMIT = 45 * 60 * 1000;
const LAST_ACTIVE_KEY = "pocketwise_last_active";

interface AuthContextType {
  user: User | null;
  accessToken: string | null;
  isLoading: boolean;
  setAuth: (
    accessToken: string,
    refreshToken: string,
    userData: User,
  ) => Promise<void>;
  logout: () => Promise<void>;
  refreshSession: () => Promise<User | null>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const refreshSessionQueue = useRef<Promise<User | null>>(Promise.resolve(null));

  const getToken = useCallback(async () => accessToken, [accessToken]);

  const onRefreshFailed = useCallback(async () => {
    setUser(null);
    setAccessToken(null);
    await clearTokens();
    await secureStorage.deleteItemAsync(LAST_ACTIVE_KEY);
    router.replace("/login");
  }, [router]);

  const logout = useCallback(async () => {
    let refreshToken: string | null = null;
    try {
      refreshToken = await getRefreshToken();
      await authApi.logout(refreshToken || undefined);
    } catch (error) {
      const message = error instanceof Error ? error.message : "Logout failed";
      console.warn(`[logout] server-side logout error: ${message}`);
    } finally {
      setUser(null);
      setAccessToken(null);
      await clearTokens();
      await secureStorage.deleteItemAsync(LAST_ACTIVE_KEY);
      router.replace("/login");
    }
  }, [router]);

  useEffect(() => {
    configureAuth({
      getToken,
      refresh: async () => {
        const refreshToken = await getRefreshToken();
        if (!refreshToken) throw new Error("No refresh token");
        const res = await authApi.refresh(refreshToken);
        if (res.accessToken) {
          await setTokens(res.accessToken, res.refreshToken);
          return res.accessToken;
        }
        throw new Error("Refresh failed");
      },
      onRefreshed: (token) => setAccessToken(token),
      onRefreshFailed,
    });
  }, [getToken, onRefreshFailed]);

  const refreshUser = useCallback(async () => {
    try {
      const me = await authApi.getProfile();
      if (me) setUser(me);
    } catch {}
  }, []);

  const refreshSession = useCallback(async () => {
    const refresh = () =>
      refreshSessionWithProfile<User>({
        getRefreshToken,
        refresh: authApi.refresh,
        saveTokens: setTokens,
        getProfile: authApi.getProfile,
        setAccessToken,
        setProfile: setUser,
        logout,
        setLoading: setIsLoading,
      });

    const queuedRefresh = refreshSessionQueue.current.then(refresh, refresh);
    refreshSessionQueue.current = queuedRefresh;
    return queuedRefresh;
  }, [logout]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- async auth bootstrap
    refreshSession();
  }, [refreshSession]);

  useEffect(() => {
    const handleAppStateChange = async (state: AppStateStatus) => {
      if (state === "background") {
        await secureStorage.setItemAsync(
          LAST_ACTIVE_KEY,
          Date.now().toString(),
        );
      } else if (state === "active" && accessToken) {
        const lastActive = await secureStorage.getItemAsync(LAST_ACTIVE_KEY);
        if (
          lastActive &&
          Date.now() - parseInt(lastActive, 10) > INACTIVITY_LIMIT
        ) {
          logout();
        }
      }
    };
    const subscription = AppState.addEventListener(
      "change",
      handleAppStateChange,
    );
    return () => subscription.remove();
  }, [accessToken, logout]);

  const setAuth = useCallback(
    async (newAccessToken: string, refreshToken: string, userData: User) => {
      setAccessToken(newAccessToken);
      setUser(userData);
      await setTokens(newAccessToken, refreshToken);
    },
    [],
  );

  return (
    <AuthContext.Provider
      value={{
        user,
        accessToken,
        isLoading,
        setAuth,
        logout,
        refreshSession,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider");
  }
  return context;
}
