import React, { type ReactNode } from "react";
import { View, Text, StyleSheet } from "react-native";
import { typography } from "@/constants/theme";

interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  action?: ReactNode;
}

export function EmptyState({ icon, title, subtitle, action }: EmptyStateProps) {
  return (
    <View style={styles.wrap}>
      {icon}
      <Text style={styles.title}>{title}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {action}
    </View>
  );
}

export function LoadingState({ text = "Loading..." }: { text?: string }) {
  return (
    <View style={styles.wrap}>
      <Text style={styles.title}>{text}</Text>
    </View>
  );
}

export function Skeleton({ style }: { style?: object }) {
  return <View style={[styles.skeleton, style]} />;
}

const styles = StyleSheet.create({
  wrap: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 32,
    gap: 12,
    minHeight: 180,
  },
  title: {
    fontSize: 15,
    fontWeight: "600",
    color: "#0f172a",
    fontFamily: typography.fontFamilySemibold,
    textAlign: "center",
  },
  subtitle: {
    fontSize: 13,
    color: "#64748b",
    fontFamily: typography.fontFamilyMedium,
    textAlign: "center",
    lineHeight: 19,
  },
  skeleton: {
    height: 14,
    borderRadius: 7,
    backgroundColor: "#e2e8f0",
    width: "100%",
  },
});