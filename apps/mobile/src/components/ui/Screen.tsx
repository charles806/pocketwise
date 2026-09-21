import React, { type ReactNode } from "react";
import {
  View,
  Text,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

interface ScreenProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
  scroll?: boolean;
  edges?: ("top" | "bottom")[];
}

export function Screen({
  children,
  style,
  contentStyle,
  scroll = false,
  edges = ["top"],
}: ScreenProps) {
  const insets = useSafeAreaInsets();

  const padding = {
    paddingTop: edges.includes("top") ? insets.top : 0,
    paddingBottom: edges.includes("bottom")
      ? insets.bottom
      : Platform.OS === "android"
        ? 8
        : 0,
  };

  if (!scroll) {
    return <View style={[styles.root, padding, style]}>{children}</View>;
  }

  return (
    <KeyboardAvoidingView
      style={[styles.root, style]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        style={styles.root}
        contentContainerStyle={[
          padding,
          { paddingBottom: padding.paddingBottom + 24 },
          contentStyle,
        ]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        {children}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: "#f8fafc" },
});

export function ScreenHeader({
  title,
  subtitle,
  right,
}: {
  title: string;
  subtitle?: string;
  right?: ReactNode;
}) {
  return (
    <View style={headerStyles.header}>
      <View style={headerStyles.headerText}>
        <Text style={headerStyles.headerTitle}>{title}</Text>
        {subtitle ? <Text style={headerStyles.headerSubtitle}>{subtitle}</Text> : null}
      </View>
      {right}
    </View>
  );
}

const headerStyles = StyleSheet.create({
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
    backgroundColor: "#fff",
    minHeight: 60,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  headerText: { flex: 1, paddingRight: 12 },
  headerTitle: {
    fontSize: 26,
    lineHeight: 32,
    fontWeight: "800",
    color: "#0f172a",
    fontFamily: "PlusJakartaSans_800ExtraBold",
  },
  headerSubtitle: {
    fontSize: 13,
    lineHeight: 19,
    color: "#64748b",
    marginTop: 4,
    fontFamily: "DMSans_500Medium",
  },
});