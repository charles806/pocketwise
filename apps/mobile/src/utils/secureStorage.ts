import { Platform } from "react-native";
import {
  deleteItemAsync as nativeDelete,
  getItemAsync as nativeGet,
  setItemAsync as nativeSet,
} from "expo-secure-store";

const webStorage = {
  getItemAsync: async (key: string) => {
    try {
      return localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItemAsync: async (key: string, value: string) => {
    try {
      localStorage.setItem(key, value);
    } catch {}
  },
  deleteItemAsync: async (key: string) => {
    try {
      localStorage.removeItem(key);
    } catch {}
  },
};

const nativeStorage = {
  getItemAsync: (key: string) => nativeGet(key),
  setItemAsync: (key: string, value: string) => nativeSet(key, value),
  deleteItemAsync: (key: string) => nativeDelete(key),
};

export const secureStorage = Platform.OS === "web" ? webStorage : nativeStorage;

const ACCESS_TOKEN_KEY = "pocketwise_access_token";
const REFRESH_TOKEN_KEY = "pocketwise_refresh_token";

export async function getAccessToken(): Promise<string | null> {
  return secureStorage.getItemAsync(ACCESS_TOKEN_KEY);
}

export async function getRefreshToken(): Promise<string | null> {
  return secureStorage.getItemAsync(REFRESH_TOKEN_KEY);
}

export async function setTokens(
  accessToken: string,
  refreshToken?: string,
): Promise<void> {
  await secureStorage.setItemAsync(ACCESS_TOKEN_KEY, accessToken);
  if (refreshToken) {
    await secureStorage.setItemAsync(REFRESH_TOKEN_KEY, refreshToken);
  }
}

export async function clearTokens(): Promise<void> {
  await secureStorage.deleteItemAsync(ACCESS_TOKEN_KEY);
  await secureStorage.deleteItemAsync(REFRESH_TOKEN_KEY);
}
