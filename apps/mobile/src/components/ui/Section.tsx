import React, { type ReactNode } from "react";
import { View, Text, StyleSheet } from "react-native";
import { typography } from "@/constants/theme";

interface SectionProps {
  title: string;
  pill?: string;
  right?: ReactNode;
  children: ReactNode;
  style?: object;
}

export function Section({ title, pill, right, children, style }: SectionProps) {
  return (
    <View style={[styles.section, style]}>
      <View style={styles.header}>
        <View style={styles.titleRow}>
          <Text style={styles.title}>{title}</Text>
          {pill ? (
            <View style={styles.pill}>
              <Text style={styles.pillText}>{pill}</Text>
            </View>
          ) : null}
        </View>
        {right}
      </View>
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: 10 },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingHorizontal: 20,
  },
  titleRow: { flexDirection: "row", alignItems: "center", gap: 8 },
  title: {
    fontSize: 14,
    fontWeight: "700",
    color: "#0f172a",
    fontFamily: "PlusJakartaSans_800ExtraBold",
  },
  pill: {
    backgroundColor: "#eef2ff",
    borderRadius: 999,
    paddingHorizontal: 8,
    paddingVertical: 2,
  },
  pillText: {
    fontSize: 11,
    fontWeight: "600",
    color: "#4f46e5",
    fontFamily: typography.fontFamilySemibold,
  },
});