import { StyleSheet, Text, View } from "react-native";
import { BarChart3 } from "lucide-react-native";
import { colors, radius, spacing, typography } from "@/constants/theme";

interface AmountMagnitudeHintProps {
  magnitude: string;
}

export function AmountMagnitudeHint({
  magnitude,
}: AmountMagnitudeHintProps) {
  return (
    <View
      accessible
      accessibilityLabel={`Amount scale: ${magnitude}`}
      style={styles.container}
    >
      <BarChart3 size={14} color={colors.primaryDark} />
      <Text style={styles.value}>{magnitude}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    minHeight: 28,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.xs,
    paddingHorizontal: spacing.sm,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.infoBorder,
    backgroundColor: colors.primaryLight,
    shadowColor: colors.primary,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.14,
    shadowRadius: 4,
    elevation: 2,
  },
  value: {
    fontFamily: typography.fontFamilySemibold,
    fontSize: 11,
    color: colors.primaryDark,
  },
});
