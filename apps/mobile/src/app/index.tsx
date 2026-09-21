import { useEffect } from "react";
import { View } from "react-native";
import { Redirect } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useOnboarding } from "@/context/OnboardingContext";

const Index = () => {
  const { accessToken, user, isLoading } = useAuth();
  const { currentStep, isRestoring, resetOnboarding } = useOnboarding();

  // The server's `onboardingComplete` flag is the source of truth for whether
  // onboarding is needed at all. On an incomplete account, the locally cached
  // step (in SecureStore) decides which step to resume at — nothing more.
  useEffect(() => {
    if (user?.onboardingComplete && currentStep !== null) {
      resetOnboarding();
    }
  }, [user?.onboardingComplete, currentStep, resetOnboarding]);

  if (isLoading || isRestoring) {
    return <View style={{ flex: 1, backgroundColor: "#fff" }} />;
  }

  if (!accessToken) {
    return <Redirect href="/login" />;
  }

  const needsOnboarding = !user?.onboardingComplete;
  if (needsOnboarding) {
    return <Redirect href="/(onboarding)" />;
  }

  return <Redirect href="/(tabs)/wallet" />;
};

export default Index;