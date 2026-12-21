import React, { forwardRef, type ComponentRef } from "react";
import { View, Text, TextInput, StyleSheet, type TextInputProps } from "react-native";
import { colors, typography } from "@/constants/theme";

interface PinInputProps extends Omit<TextInputProps, "onChangeText"> {
  length?: number;
  error?: string;
  onChangeText?: (pin: string) => void;
}

export const PinInput = forwardRef<ComponentRef<typeof TextInput>, PinInputProps>(
  ({ length = 4, error, onChangeText, value, ...rest }, ref) => {
    const filled = value?.length || 0;
    return (
      <View style={styles.wrap}>
        <View style={styles.row}>
          {Array.from({ length }).map((_, i) => (
            <View
              key={i}
              style={[
                styles.box,
                i < filled && styles.boxFilled,
                i === filled && styles.boxActive,
                Boolean(error) && styles.boxError,
              ]}
            >
              <Text style={[styles.dot, i < filled && styles.dotFilled]}>
                {i < filled ? "●" : ""}
              </Text>
            </View>
          ))}
        </View>
        <TextInput
          ref={ref}
          value={value}
          keyboardType="number-pad"
          maxLength={length}
          onChangeText={onChangeText}
          caretHidden
          style={styles.hidden}
          {...rest}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    );
  }
);

PinInput.displayName = "PinInput";

const styles = StyleSheet.create({
  wrap: { alignItems: "center" },
  row: { flexDirection: "row", gap: 16, marginBottom: 12 },
  box: {
    width: 64,
    height: 64,
    borderRadius: 14,
    borderWidth: 1.5,
    borderColor: "#e2e8f0",
    backgroundColor: "#f8f7fb",
    justifyContent: "center",
    alignItems: "center",
  },
  boxFilled: { borderColor: "#4f46e5", backgroundColor: "#eef2ff" },
  boxActive: { borderColor: "#4f46e5" },
  boxError: { borderColor: "#e11d48", backgroundColor: "#fef2f2" },
  dot: { fontSize: 18, color: "transparent", fontFamily: typography.fontFamilyBold },
  dotFilled: { color: "#4f46e5", fontSize: 22 },
  hidden: { position: "absolute", width: 1, height: 1, opacity: 0 },
  error: {
    fontSize: 11,
    color: "#e11d48",
    fontWeight: "600",
    fontFamily: typography.fontFamilySemibold,
    textAlign: "center",
  },
});