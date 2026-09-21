import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import Toast from "react-native-toast-message";
import { Text, TextInput, View } from "react-native";
import { useEffect } from "react";
import { useFonts } from "expo-font";
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_600SemiBold,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";
import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
} from "@expo-google-fonts/plus-jakarta-sans";
import { AuthProvider } from "../context/AuthContext";
import { OnboardingProvider } from "../context/OnboardingContext";
import { ToastProvider } from "../context/ToastContext";
import { useFcmToken } from "../hooks/useFcmToken";
import { toastConfig } from "../components/ui/toastConfig";
import "../global.css";

const queryClient = new QueryClient();

const TextWithDefaults = Text as typeof Text & {
  defaultProps?: { style?: unknown };
};
const TextInputWithDefaults = TextInput as typeof TextInput & {
  defaultProps?: { style?: unknown };
};

TextWithDefaults.defaultProps = {
  ...TextWithDefaults.defaultProps,
  style: [
    { fontFamily: "DMSans_400Regular" },
    TextWithDefaults.defaultProps?.style,
  ],
};
TextInputWithDefaults.defaultProps = {
  ...TextInputWithDefaults.defaultProps,
  style: [
    { fontFamily: "DMSans_400Regular" },
    TextInputWithDefaults.defaultProps?.style,
  ],
};

const applyTextDefaults = () => {
  TextWithDefaults.defaultProps = {
    ...TextWithDefaults.defaultProps,
    style: [
      { fontFamily: "DMSans_400Regular" },
      TextWithDefaults.defaultProps?.style,
    ],
  };
  TextInputWithDefaults.defaultProps = {
    ...TextInputWithDefaults.defaultProps,
    style: [
      { fontFamily: "DMSans_400Regular" },
      TextInputWithDefaults.defaultProps?.style,
    ],
  };
};

applyTextDefaults();
(Text as any).defaultProps = {
  ...(Text as any).defaultProps,
  style: [{ fontFamily: "DMSans_400Regular" }, (Text as any).defaultProps?.style],
};
(TextInput as any).defaultProps = {
  ...(TextInput as any).defaultProps,
  style: [{ fontFamily: "DMSans_400Regular" }, (TextInput as any).defaultProps?.style],
};

function FcmTokenRegistrar() {
  useFcmToken();
  return null;
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_600SemiBold,
    DMSans_700Bold,
    PlusJakartaSans_400Regular,
    PlusJakartaSans_500Medium,
    PlusJakartaSans_600SemiBold,
    PlusJakartaSans_700Bold,
    PlusJakartaSans_800ExtraBold,
  });

  useEffect(() => {
    console.log("FONT_LOAD_STATUS", {
      fontsLoaded,
      fontError: fontError ? String(fontError) : null,
    });
  }, [fontsLoaded, fontError]);

  if (!fontsLoaded) {
    return <View style={{ flex: 1, backgroundColor: "#f8fafc" }} />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <OnboardingProvider>
          <ToastProvider>
            <Stack screenOptions={{ headerShown: false }} />
            <Toast config={toastConfig} position="top" topOffset={75} />
            <FcmTokenRegistrar />
          </ToastProvider>
        </OnboardingProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
}