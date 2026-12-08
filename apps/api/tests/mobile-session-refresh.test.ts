import {
  finishOnboardingIfConfirmed,
  refreshSession,
} from "../../mobile/src/utils/sessionRefresh";

describe("mobile session refresh", () => {
  const createOptions = () => ({
    getRefreshToken: jest.fn(async () => "refresh-token"),
    refresh: jest.fn(async () => ({
      accessToken: "access-token",
      refreshToken: "next-refresh-token",
    })),
    saveTokens: jest.fn(async () => undefined),
    getProfile: jest.fn(async () => ({
      id: "user-1",
      onboardingComplete: true,
    })),
    setAccessToken: jest.fn(),
    setProfile: jest.fn(),
    logout: jest.fn(async () => undefined),
    setLoading: jest.fn(),
  });

  it("returns and stores the refreshed profile on success", async () => {
    const options = createOptions();

    const profile = await refreshSession(options);

    expect(profile).toEqual({ id: "user-1", onboardingComplete: true });
    expect(options.saveTokens).toHaveBeenCalledWith(
      "access-token",
      "next-refresh-token",
    );
    expect(options.setProfile).toHaveBeenCalledWith(profile);
    expect(options.logout).not.toHaveBeenCalled();
    expect(options.setLoading).toHaveBeenCalledWith(false);
  });

  it("logs out and returns null when refresh fails", async () => {
    const options = createOptions();
    options.refresh.mockRejectedValue(new Error("refresh failed"));

    await expect(refreshSession(options)).resolves.toBeNull();

    expect(options.logout).toHaveBeenCalledTimes(1);
    expect(options.setProfile).not.toHaveBeenCalled();
  });

  it("returns null without logging out when the refresh token is missing", async () => {
    const options = createOptions();
    options.getRefreshToken.mockResolvedValue(null);

    await expect(refreshSession(options)).resolves.toBeNull();

    expect(options.refresh).not.toHaveBeenCalled();
    expect(options.logout).not.toHaveBeenCalled();
    expect(options.setLoading).toHaveBeenCalledWith(false);
  });
});

describe("mobile onboarding completion", () => {
  it("clears progress and navigates only after the refreshed profile confirms completion", async () => {
    const finish = jest.fn(async () => undefined);
    const navigate = jest.fn();

    await expect(
      finishOnboardingIfConfirmed(
        { onboardingComplete: true },
        finish,
        navigate,
      ),
    ).resolves.toBe(true);

    expect(finish).toHaveBeenCalledTimes(1);
    expect(navigate).toHaveBeenCalledTimes(1);
  });

  it.each([null, {}, { onboardingComplete: false }])(
    "keeps onboarding progress and does not navigate when refresh is unconfirmed (%p)",
    async (profile) => {
      const finish = jest.fn(async () => undefined);
      const navigate = jest.fn();

      await expect(
        finishOnboardingIfConfirmed(profile, finish, navigate),
      ).resolves.toBe(false);

      expect(finish).not.toHaveBeenCalled();
      expect(navigate).not.toHaveBeenCalled();
    },
  );
});
