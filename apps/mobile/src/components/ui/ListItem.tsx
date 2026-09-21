import React, { type ReactNode } from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import { ChevronRight } from "lucide-react-native";
import { typography } from "@/constants/theme";

interface ListItemProps {
  icon?: ReactNode;
  title: string;
  subtitle?: string;
  right?: ReactNode;
  onPress?: () => void;
  showChevron?: boolean;
  danger?: boolean;
}

export function ListItem({
  icon,
  title,
  subtitle,
  right,
  onPress,
  showChevron = false,
  danger = false,
}: ListItemProps) {
  const content = (
    <View style={styles.row}>
      <View style={styles.left}>
        {icon}
        <View style={styles.textCol}>
          <Text
            style={[styles.title, danger && styles.titleDanger]}
            numberOfLines={1}
          >
            {title}
          </Text>
          {subtitle ? (
            <Text style={styles.subtitle} numberOfLines={1}>
              {subtitle}
            </Text>
          ) : null}
        </View>
      </View>
      <View style={styles.right}>
        {right}
        {showChevron ? <ChevronRight size={18} color="#94a3b8" /> : null}
      </View>
    </View>
  );

  if (onPress) {
    return (
      <Pressable onPress={onPress} style={styles.pressable}>
        {content}
      </Pressable>
    );
  }

  return <View style={styles.pressable}>{content}</View>;
}

const styles = StyleSheet.create({
  pressable: { paddingHorizontal: 20 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  left: { flexDirection: "row", alignItems: "center", gap: 12, flex: 1 },
  right: { flexDirection: "row", alignItems: "center", gap: 8 },
  textCol: { flex: 1 },
  title: {
    fontSize: 15,
    fontWeight: "500",
    color: "#0f172a",
    fontFamily: typography.fontFamilyMedium,
  },
  titleDanger: { color: "#e11d48" },
  subtitle: {
    fontSize: 12,
    color: "#64748b",
    fontFamily: typography.fontFamily,
    marginTop: 2,
  },
});