import React, { createContext, useCallback, useContext, useRef, useState } from "react";
import { Animated, Text, View, StyleSheet, SafeAreaView } from "react-native";
import type { BaseToastProps } from "react-native-toast-message";
import { typography } from "@/constants/theme";

type ToastType = "info" | "warning" | "error";

type ToastState = {
  visible: boolean;
  type: ToastType;
  text1?: string;
  text2?: string;
};

type ToastContextValue = {
  show: (type: ToastType, text1?: string, text2?: string, duration?: number) => void;
};

const ToastContext = createContext<ToastContextValue | null>(null);

const COLORS: Record<ToastType, string> = {
  info: "#4f46e5",
  warning: "#d97706",
  error: "#dc2626",
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastState>({ visible: false, type: "info" });
  const [translateY] = useState(() => new Animated.Value(20));
  const [opacity] = useState(() => new Animated.Value(0));
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const hide = useCallback(() => {
    Animated.timing(opacity, {
      toValue: 0,
      duration: 200,
      useNativeDriver: true,
    }).start(() => setToast((t) => ({ ...t, visible: false })));
  }, [opacity]);

  const show = useCallback(
    (type: ToastType, text1?: string, text2?: string, duration = 3000) => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
      setToast({ visible: true, type, text1, text2 });
      translateY.setValue(20);
      opacity.setValue(0);
      Animated.parallel([
        Animated.timing(translateY, { toValue: 0, duration: 250, useNativeDriver: true }),
        Animated.timing(opacity, { toValue: 1, duration: 250, useNativeDriver: true }),
      ]).start();
      timeoutRef.current = setTimeout(hide, duration);
    },
    [hide, translateY, opacity]
  );

  return (
    <ToastContext.Provider value={{ show }}>
      {children}
      {toast.visible && (
        <SafeAreaView style={styles.wrapper} pointerEvents="none">
          <Animated.View
            style={[
              styles.toast,
              {
                opacity,
                transform: [{ translateY }],
              },
            ]}
          >
            {toast.text1 ? (
              <Text style={styles.title} maxFontSizeMultiplier={1.2}>
                {toast.text1}
              </Text>
            ) : null}
            {toast.text2 ? (
              <Text style={styles.message} maxFontSizeMultiplier={1.2}>
                {toast.text2}
              </Text>
            ) : null}
          </Animated.View>
        </SafeAreaView>
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error("useToast must be used within a ToastProvider");
  return ctx;
}

const styles = StyleSheet.create({
  wrapper: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: "center",
    justifyContent: "center",
    zIndex: 999,
  },
  toast: {
    width: "88%",
    maxWidth: 420,
    backgroundColor: "#fff",
    borderRadius: 18,
    paddingHorizontal: 18,
    paddingVertical: 14,
    borderWidth: 1,
    borderColor: "#e2e8f0",
    shadowOffset: { width: 0, height: 5 },
    shadowOpacity: 0.28,
    shadowRadius: 7,
    elevation: 5,
  },
  title: {
    fontFamily: typography.fontFamilyBold,
    fontSize: 14,
    color: "#0f172a",
    marginBottom: 3,
    textAlign: "left",
  },
  message: {
    fontFamily: typography.fontFamily,
    color: "#475569",
    fontSize: 13,
    lineHeight: 19,
    textAlign: "left",
  },
});

const libraryToastStyles = StyleSheet.create({
  toast: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    width: "88%",
    maxWidth: 420,
    minHeight: 58,
    paddingHorizontal: 16,
    paddingVertical: 12,
    justifyContent: "flex-start",
    backgroundColor: "#ffffff",
    borderRadius: 18,
    borderWidth: 1,
    borderColor: "#e2e8f0",
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 999,
    flexShrink: 0,
  },
  content: { flex: 1, flexShrink: 1 },
  title: {
    fontFamily: typography.fontFamilyBold,
    fontSize: 14,
    lineHeight: 19,
    color: "#0f172a",
    textAlign: "left",
  },
  message: {
    fontFamily: typography.fontFamily,
    fontSize: 13,
    lineHeight: 19,
    color: "#475569",
    textAlign: "left",
  },
});

function LibraryToast({ type, text1, text2 }: BaseToastProps & { type: ToastType }) {
  return (
    <View style={libraryToastStyles.toast}>
      <View style={[libraryToastStyles.dot, { backgroundColor: COLORS[type] }]} />
      <View style={libraryToastStyles.content}>
        {text1 ? (
          <Text style={libraryToastStyles.title} maxFontSizeMultiplier={1.2}>
            {text1}
          </Text>
        ) : null}
        {text2 ? (
          <Text style={libraryToastStyles.message} maxFontSizeMultiplier={1.2}>
            {text2}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

export const toastConfig = {
  info: (props: BaseToastProps) => <LibraryToast type="info" {...props} />,
  warning: (props: BaseToastProps) => <LibraryToast type="warning" {...props} />,
  error: (props: BaseToastProps) => <LibraryToast type="error" {...props} />,
};