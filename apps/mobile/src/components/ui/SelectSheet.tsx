import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  Pressable,
  StyleSheet,
  ScrollView,
  TextInput,
} from "react-native";
import { Check, ChevronRight, Search } from "lucide-react-native";
import { BottomSheet } from "./BottomSheet";
import { colors, radius, spacing, typography } from "@/constants/theme";

interface SelectOption {
  label: string;
  value: string;
  disabled?: boolean;
}

interface SelectSheetProps {
  title: string;
  options: SelectOption[];
  value?: string;
  onSelect: (value: string) => void;
  placeholder?: string;
  searchable?: boolean;
  searchPlaceholder?: string;
}

export function SelectSheet({
  title,
  options,
  value,
  onSelect,
  placeholder = "Select an option",
  searchable = false,
  searchPlaceholder = "Search",
}: SelectSheetProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const selected = options.find((o) => o.value === value);
  const filteredOptions = useMemo(() => {
    const query = search.trim().toLowerCase();
    return query
      ? options.filter((option) =>
          option.label.toLowerCase().includes(query),
        )
      : options;
  }, [options, search]);

  return (
    <>
      <Pressable
        style={styles.picker}
        onPress={() => {
          setSearch("");
          setOpen(true);
        }}
      >
        <Text
          style={[styles.pickerText, !selected && styles.pickerPlaceholder]}
        >
          {selected?.label || placeholder}
        </Text>
        <ChevronRight size={18} color="#94a3b8" />
      </Pressable>
      <BottomSheet visible={open} onClose={() => setOpen(false)}>
        <Text style={styles.sheetTitle}>{title}</Text>
        {searchable ? (
          <View style={styles.searchWrap}>
            <Search size={18} color={colors.muted} />
            <TextInput
              value={search}
              onChangeText={setSearch}
              placeholder={searchPlaceholder}
              placeholderTextColor={colors.muted2}
              style={styles.searchInput}
              autoCapitalize="none"
              autoCorrect={false}
              accessibilityLabel={searchPlaceholder}
            />
          </View>
        ) : null}
        <ScrollView
          style={{ maxHeight: 400 }}
          contentContainerStyle={{ paddingBottom: 12 }}
          keyboardShouldPersistTaps="handled"
        >
          {filteredOptions.map((opt) => (
            <Pressable
              key={opt.value}
              style={[
                styles.option,
                opt.value === value && styles.optionSelected,
                opt.disabled && styles.optionDisabled,
              ]}
              disabled={opt.disabled}
              onPress={() => {
                onSelect(opt.value);
                setSearch("");
                setOpen(false);
              }}
            >
              <Text
                style={[
                  styles.optionText,
                  opt.value === value && styles.optionTextSelected,
                  opt.disabled && styles.optionTextDisabled,
                ]}
              >
                {opt.label}
              </Text>
              {opt.value === value ? (
                <Check size={16} color="#4f46e5" />
              ) : null}
            </Pressable>
          ))}
          {filteredOptions.length === 0 ? (
            <Text style={styles.emptyText}>No matching options.</Text>
          ) : null}
        </ScrollView>
      </BottomSheet>
    </>
  );
}

const styles = StyleSheet.create({
  picker: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    backgroundColor: "#f8f7fb",
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  pickerText: {
    fontSize: 15,
    color: "#0f172a",
    fontFamily: typography.fontFamily,
  },
  pickerPlaceholder: { color: "#94a3b8" },
  sheetTitle: {
    fontSize: 18,
    fontWeight: "700",
    color: "#0f172a",
    fontFamily: "PlusJakartaSans_700Bold",
    marginBottom: 12,
  },
  searchWrap: {
    minHeight: 46,
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    marginBottom: spacing.sm,
    paddingHorizontal: spacing.md,
    backgroundColor: colors.inputBg,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: radius.md,
  },
  searchInput: {
    flex: 1,
    paddingVertical: spacing.sm,
    color: colors.text,
    fontSize: 14,
    fontFamily: typography.fontFamily,
  },
  emptyText: {
    padding: spacing.lg,
    textAlign: "center",
    color: colors.muted,
    fontFamily: typography.fontFamily,
  },
  option: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingVertical: 14,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  optionSelected: { backgroundColor: "#eef2ff" },
  optionDisabled: { opacity: 0.5 },
  optionText: {
    fontSize: 15,
    color: "#0f172a",
    fontFamily: typography.fontFamily,
  },
  optionTextSelected: {
    color: "#4f46e5",
    fontWeight: "600",
    fontFamily: typography.fontFamilySemibold,
  },
  optionTextDisabled: { color: "#94a3b8" },
});