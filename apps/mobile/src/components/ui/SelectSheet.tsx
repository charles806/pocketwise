import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import { Check, ChevronRight } from "lucide-react-native";
import { BottomSheet } from "./BottomSheet";
import { typography } from "@/constants/theme";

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
}

export function SelectSheet({
  title,
  options,
  value,
  onSelect,
  placeholder = "Select an option",
}: SelectSheetProps) {
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <>
      <Pressable style={styles.picker} onPress={() => setOpen(true)}>
        <Text
          style={[styles.pickerText, !selected && styles.pickerPlaceholder]}
        >
          {selected?.label || placeholder}
        </Text>
        <ChevronRight size={18} color="#94a3b8" />
      </Pressable>
      <BottomSheet visible={open} onClose={() => setOpen(false)}>
        <Text style={styles.sheetTitle}>{title}</Text>
        <ScrollView
          style={{ maxHeight: 400 }}
          contentContainerStyle={{ paddingBottom: 12 }}
        >
          {options.map((opt) => (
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