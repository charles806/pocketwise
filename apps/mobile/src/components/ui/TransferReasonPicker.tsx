import { useState } from "react";
import {
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { Check, ChevronDown } from "lucide-react-native";
import {
  getReasonLabel,
  getReasonsByCategory,
} from "@repo/ui/transfer-reasons";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { colors, radius, spacing, typography } from "@/constants/theme";

interface TransferReasonPickerProps {
  value: string;
  onSelect: (value: string) => void;
}

const REASONS_BY_CATEGORY = getReasonsByCategory();

export function TransferReasonPicker({
  value,
  onSelect,
}: TransferReasonPickerProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`Transfer reason: ${getReasonLabel(value) ?? "choose a reason"}`}
        onPress={() => setOpen(true)}
        style={styles.trigger}
      >
        <View style={styles.triggerText}>
          <Text style={styles.label}>Reason</Text>
          <Text style={[styles.value, !value && styles.placeholder]}>
            {getReasonLabel(value) ?? "Choose a reason"}
          </Text>
        </View>
        <ChevronDown size={19} color={colors.muted} />
      </Pressable>

      <BottomSheet visible={open} onClose={() => setOpen(false)}>
        <Text style={styles.title}>Choose a reason</Text>
        <Text style={styles.subtitle}>Pick the closest match</Text>
        <ScrollView
          style={styles.scroll}
          contentContainerStyle={styles.groups}
          showsVerticalScrollIndicator={false}
        >
          {Object.entries(REASONS_BY_CATEGORY).map(([category, reasons]) => (
            <View key={category} style={styles.group}>
              <View style={styles.categoryHeading}>
                <View style={styles.rule} />
                <Text style={styles.category}>{category}</Text>
                <View style={styles.rule} />
              </View>
              <View style={styles.options}>
                {reasons.map((reason) => {
                  const selected = reason.id === value;
                  return (
                    <Pressable
                      key={reason.id}
                      accessibilityRole="button"
                      accessibilityState={{ selected }}
                      onPress={() => {
                        onSelect(reason.id);
                        setOpen(false);
                      }}
                      style={[
                        styles.option,
                        selected && styles.optionSelected,
                      ]}
                    >
                      <Text
                        style={[
                          styles.optionText,
                          selected && styles.optionTextSelected,
                        ]}
                      >
                        {reason.label}
                      </Text>
                      {selected ? (
                        <Check size={16} color={colors.primary} />
                      ) : null}
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </ScrollView>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  trigger: {
    minHeight: 62,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.inputBg,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  triggerText: { flex: 1, gap: spacing.xs },
  label: {
    fontFamily: typography.fontFamilySemibold,
    color: colors.textSecondary,
    fontSize: 11,
  },
  value: {
    fontFamily: typography.fontFamilyMedium,
    color: colors.text,
    fontSize: 14,
  },
  placeholder: { color: colors.muted2 },
  title: {
    fontFamily: typography.headingFontBold,
    color: colors.text,
    fontSize: 19,
  },
  subtitle: {
    fontFamily: typography.fontFamily,
    color: colors.muted,
    fontSize: 13,
    marginTop: spacing.xs,
    marginBottom: spacing.lg,
  },
  scroll: { maxHeight: 520 },
  groups: { gap: spacing.lg, paddingBottom: spacing.md },
  group: { gap: spacing.sm },
  categoryHeading: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  rule: {
    height: 1,
    flex: 1,
    maxWidth: 42,
    backgroundColor: colors.border,
  },
  category: {
    fontFamily: typography.fontFamilySemibold,
    color: colors.muted,
    fontSize: 11,
    textTransform: "uppercase",
    letterSpacing: 0.45,
  },
  options: { flexDirection: "row", flexWrap: "wrap", gap: spacing.sm },
  option: {
    width: "46%",
    minHeight: 48,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.borderLight,
  },
  optionSelected: {
    backgroundColor: colors.primaryLight,
    borderColor: colors.primary,
    borderTopWidth: 2,
  },
  optionText: {
    flex: 1,
    fontFamily: typography.fontFamily,
    color: colors.textSecondary,
    fontSize: 12,
    lineHeight: 17,
    marginRight: spacing.xs,
  },
  optionTextSelected: {
    fontFamily: typography.fontFamilySemibold,
    color: colors.primaryDark,
  },
});
