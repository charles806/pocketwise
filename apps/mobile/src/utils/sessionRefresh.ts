export interface RefreshedProfile {
  onboardingComplete?: boolean;
}

interface RefreshSessionOptions<Profile extends RefreshedProfile> {
  getRefreshToken: () => Promise<string | null>;
  refresh: (refreshToken: string) => Promise<{
    accessToken?: string;
    refreshToken: string;
  }>;
  saveTokens: (accessToken: string, refreshToken: string) => Promise<void>;
  getProfile: () => Promise<Profile | null>;
  setAccessToken: (accessToken: string) => void;
  setProfile: (profile: Profile) => void;
  clearLocalSession: () => Promise<void>;
  setLoading: (loading: boolean) => void;
}

export async function refreshSession<Profile extends RefreshedProfile>(
  options: RefreshSessionOptions<Profile>,
): Promise<Profile | null> {
  const {
    getRefreshToken,
    refresh,
    saveTokens,
    getProfile,
    setAccessToken,
    setProfile,
    clearLocalSession,
    setLoading,
  } = options;

  try {
    const refreshToken = await getRefreshToken();
    if (!refreshToken) return null;

    const response = await refresh(refreshToken);
    if (!response.accessToken) {
      await clearLocalSession();
      return null;
    }

    setAccessToken(response.accessToken);
    await saveTokens(response.accessToken, response.refreshToken);
    const profile = await getProfile();
    if (!profile) return null;

    setProfile(profile);
    return profile;
  } catch (error) {
    const status =
      typeof error === "object" &&
      error !== null &&
      "status" in error &&
      typeof error.status === "number"
        ? error.status
        : undefined;
    if (status === 401 || status === 403) {
      await clearLocalSession();
    }
    return null;
  } finally {
    setLoading(false);
  }
}

export async function finishOnboardingIfConfirmed(
  profile: RefreshedProfile | null,
  finishOnboarding: () => Promise<void>,
  navigateToWallet: () => void,
): Promise<boolean> {
  if (!profile?.onboardingComplete) return false;

  await finishOnboarding();
  navigateToWallet();
  return true;
}
