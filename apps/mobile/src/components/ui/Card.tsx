import React, { type ReactNode } from "react";
import { View, Text, StyleSheet, type ViewStyle, type StyleProp } from "react-native";
import { colors, radius, shadow, typography } from "@/constants/theme";

interface CardProps {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  title?: string;
  subtitle?: string;
}

export function Card({ children, style, title, subtitle }: CardProps) {
  return (
    <View style={[styles.card, style]}>
      {title ? (
        <View style={styles.header}>
          <View>
            <Text style={styles.title}>{title}</Text>
            {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
          </View>
        </View>
      ) : null}
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: "#fff",
    borderRadius: radius.card,
    borderWidth: 1,
    borderColor: "#f1f5f9",
    padding: 20,
    gap: 12,
    ...shadow.card,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  title: {
    fontSize: 16,
    fontWeight: "800",
    color: "#0f172a",
    fontFamily: "PlusJakartaSans_800ExtraBold",
  },
  subtitle: {
    fontSize: 13,
    color: "#64748b",
    fontFamily: typography.fontFamilyMedium,
    fontWeight: "500",
  },
});