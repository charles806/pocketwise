import React, { useState } from "react";
import { View, Text, Pressable, StyleSheet, ScrollView } from "react-native";
import { ChevronRight, Search } from "lucide-react-native";
import { BottomSheet } from "./BottomSheet";
import { NIGERIAN_STATES } from "@/constants";
import { typography } from "@/constants/theme";

interface StateSelectorProps {
  value?: string;
  onSelect: (state: string) => void;
}

export function StateSelector({ value, onSelect }: StateSelectorProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const filtered = NIGERIAN_STATES.filter((s) =>
    s.toLowerCase().includes(search.toLowerCase())
  );
  return (
    <>
      <Pressable style={styles.picker} onPress={() => setOpen(true)}>
        <Text
          style={[styles.pickerText, !value && styles.pickerPlaceholder]}
        >
          {value || "Select State"}
        </Text>
        <ChevronRight size={18} color="#94a3b8" />
      </Pressable>
      <BottomSheet visible={open} onClose={() => setOpen(false)}>
        <Text style={styles.sheetTitle}>Select State</Text>
        <View style={styles.searchRow}>
          <Search size={18} color="#94a3b8" />
          <Text style={styles.searchInput}>Search states...</Text>
        </View>
        <ScrollView
          style={{ maxHeight: 360 }}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 12 }}
        >
          {filtered.map((s) => (
            <Pressable
              key={s}
              style={[
                styles.option,
                s === value && styles.optionSelected,
              ]}
              onPress={() => {
                onSelect(s);
                setOpen(false);
                setSearch("");
              }}
            >
              <Text
                style={[
                  styles.optionText,
                  s === value && styles.optionTextSelected,
                ]}
              >
                {s}
              </Text>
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
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    backgroundColor: "#f8f7fb",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    borderRadius: 12,
    paddingHorizontal: 12,
    paddingVertical: 10,
    marginBottom: 12,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    color: "#94a3b8",
    fontFamily: typography.fontFamily,
  },
  option: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 12,
  },
  optionSelected: { backgroundColor: "#eef2ff" },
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
});