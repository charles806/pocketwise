import React, { type ReactNode } from "react";
import {
  Pressable,
  Text,
  ActivityIndicator,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { colors, radius, shadow, typography } from "@/constants/theme";

interface ButtonProps {
  title: string;
  onPress: () => void;
  loading?: boolean;
  disabled?: boolean;
  variant?: "primary" | "secondary" | "ghost" | "danger";
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
  size?: "md" | "lg";
}

export function Button({
  title,
  onPress,
  loading = false,
  disabled = false,
  variant = "primary",
  icon,
  style,
  size = "lg",
}: ButtonProps) {
  const inactive = disabled || loading;

  if (variant === "primary") {
    return (
      <Pressable
        onPress={onPress}
        disabled={inactive}
        style={({ pressed }) => [styles.wrap, pressed && styles.pressed, style]}
      >
        <LinearGradient
          colors={inactive ? ["#cbd5e1", "#cbd5e1"] : ["#4f46e5", "#4338ca"]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={[styles.button, size === "lg" ? styles.buttonLg : styles.buttonMd]}
        >
          {loading ? (
            <ActivityIndicator color="#fff" />
          ) : (
            <>
              {icon}
              <Text style={styles.primaryText}>{title}</Text>
            </>
          )}
        </LinearGradient>
      </Pressable>
    );
  }

  const bg =
    variant === "danger"
      ? inactive
        ? "#fecaca"
        : "#e11d48"
      : variant === "ghost"
        ? "transparent"
        : inactive
          ? "#e2e8f0"
          : "#fff";

  const fg =
    variant === "danger"
      ? inactive
        ? "#fff"
        : "#fff"
      : variant === "ghost"
        ? colors.primary
        : inactive
          ? "#94a3b8"
          : colors.textSecondary;

  const border = variant === "ghost" ? "transparent" : "#e2e8f0";

  return (
    <Pressable
      onPress={onPress}
      disabled={inactive}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: bg,
          borderWidth: variant === "ghost" ? 0 : 1,
          borderColor: border,
        },
        size === "lg" ? styles.buttonLg : styles.buttonMd,
        pressed && styles.pressed,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={fg} />
      ) : (
        <>
          {icon}
          <Text style={[styles.secondaryText, { color: fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  wrap: { borderRadius: radius.lg, overflow: "hidden" },
  button: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    borderRadius: radius.lg,
  },
  buttonLg: { minHeight: 52, paddingHorizontal: 16 },
  buttonMd: { minHeight: 44, paddingHorizontal: 16 },
  primaryText: {
    color: "#fff",
    fontSize: typography.sizes.base,
    fontWeight: "700",
    fontFamily: typography.fontFamilyBold,
  },
  secondaryText: {
    fontSize: typography.sizes.base,
    fontWeight: "700",
    fontFamily: typography.fontFamilyBold,
  },
  pressed: { opacity: 0.85, transform: [{ scale: 0.99 }] },
});