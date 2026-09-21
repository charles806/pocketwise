import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect,
  type ReactNode,
} from "react";
import { secureStorage } from "@/utils/secureStorage";

const ONBOARDING_STEP_KEY = "pocketwise_onboarding_step";

export type OnboardingStep = "pin" | "goal" | "address";

const STEP_ORDER: OnboardingStep[] = ["pin", "goal", "address"];

function isOnboardingStep(value: string | null): value is OnboardingStep {
  return STEP_ORDER.includes(value as OnboardingStep);
}

interface OnboardingContextType {
  currentStep: OnboardingStep | null;
  stepIndex: number;
  totalSteps: number;
  isRestoring: boolean;
  startOnboarding: () => Promise<void>;
  completeStep: () => Promise<void>;
  finishOnboarding: () => Promise<void>;
  resetOnboarding: () => Promise<void>;
}

const OnboardingContext = createContext<OnboardingContextType | undefined>(
  undefined,
);

export function OnboardingProvider({ children }: { children: ReactNode }) {
  const [currentStep, setCurrentStep] = useState<OnboardingStep | null>(null);
  const [isRestoring, setIsRestoring] = useState(true);

  useEffect(() => {
    secureStorage
      .getItemAsync(ONBOARDING_STEP_KEY)
      .then((saved) => {
        if (isOnboardingStep(saved)) setCurrentStep(saved);
      })
      .finally(() => setIsRestoring(false));
  }, []);

  const startOnboarding = useCallback(async () => {
    await secureStorage.setItemAsync(ONBOARDING_STEP_KEY, STEP_ORDER[0]);
    setCurrentStep(STEP_ORDER[0]);
  }, []);

  const finishOnboarding = useCallback(async () => {
    await secureStorage.deleteItemAsync(ONBOARDING_STEP_KEY);
    setCurrentStep(null);
  }, []);

  const resetOnboarding = useCallback(async () => {
    await secureStorage.deleteItemAsync(ONBOARDING_STEP_KEY);
    setCurrentStep(null);
  }, []);

  const completeStep = useCallback(async () => {
    if (!currentStep) return;
    const index = STEP_ORDER.indexOf(currentStep);
    const next = STEP_ORDER[index + 1];
    if (next) {
      await secureStorage.setItemAsync(ONBOARDING_STEP_KEY, next);
      setCurrentStep(next);
    } else {
      await resetOnboarding();
    }
  }, [currentStep, resetOnboarding]);

  const stepIndex = currentStep ? STEP_ORDER.indexOf(currentStep) : -1;

  return (
    <OnboardingContext.Provider
      value={{
        currentStep,
        stepIndex,
        totalSteps: STEP_ORDER.length,
        isRestoring,
        startOnboarding,
        completeStep,
        finishOnboarding,
        resetOnboarding,
      }}
    >
      {children}
    </OnboardingContext.Provider>
  );
}

export function useOnboarding() {
  const context = useContext(OnboardingContext);
  if (context === undefined) {
    throw new Error("useOnboarding must be used within an OnboardingProvider");
  }
  return context;
}