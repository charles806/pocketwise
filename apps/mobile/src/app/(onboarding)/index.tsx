import { useEffect, useCallback } from "react";
import { View } from "react-native";
import { useRouter } from "expo-router";
import { useAuth } from "@/context/AuthContext";
import { useOnboarding } from "@/context/OnboardingContext";
import { PinStep } from "./steps/PinStep";
import { GoalStep } from "./steps/GoalStep";
import { AddressStep } from "./steps/AddressStep";

export default function Onboarding() {
  const router = useRouter();
  const { currentStep, stepIndex, totalSteps, isRestoring, startOnboarding, completeStep, finishOnboarding } =
    useOnboarding();
  const { refreshSession } = useAuth();

  useEffect(() => {
    if (!isRestoring && !currentStep) {
      startOnboarding();
    }
  }, [isRestoring, currentStep, startOnboarding]);

  const handleComplete = useCallback(async () => {
    const isLast = stepIndex === totalSteps - 1;
    if (isLast) {
      await refreshSession();
      await finishOnboarding();
      router.replace("/(tabs)/wallet");
    } else {
      await completeStep();
    }
  }, [stepIndex, totalSteps, refreshSession, finishOnboarding, completeStep, router]);

  if (isRestoring || !currentStep) {
    return <View style={{ flex: 1, backgroundColor: "#fff" }} />;
  }

  switch (currentStep) {
    case "pin":
      return <PinStep onComplete={handleComplete} />;
    case "goal":
      return <GoalStep onComplete={handleComplete} />;
    case "address":
      return <AddressStep onComplete={handleComplete} />;
    default:
      return <View style={{ flex: 1, backgroundColor: "#fff" }} />;
  }
}