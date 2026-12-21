import React, { forwardRef, type ComponentRef } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Keyboard,
  type TextInputProps,
} from "react-native";
import { colors, typography } from "@/constants/theme";

interface OTPInputProps extends Omit<TextInputProps, "onChangeText"> {
  length?: 6;
  onChangeText?: (otp: string) => void;
  error?: string;
}

export const OTPInput = forwardRef<ComponentRef<typeof TextInput>, OTPInputProps>(
  ({ length = 6, error, onChangeText, value, ...rest }, ref) => {
    const filled = value?.length || 0;
    const digits = (value || "").split("");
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
              <TextInput
                ref={i === 0 ? ref : undefined}
                style={styles.char}
                value={digits[i] || ""}
                maxLength={1}
                keyboardType="number-pad"
                caretHidden
                editable={false}
              />
            </View>
          ))}
        </View>
        <TextInput
          value={value}
          keyboardType="number-pad"
          maxLength={length}
          onChangeText={(text) => {
            const cleaned = text.replace(/[^0-9]/g, "").slice(0, length);
            onChangeText?.(cleaned);
            if (cleaned.length === length) Keyboard.dismiss();
          }}
          autoFocus
          style={styles.hidden}
          {...rest}
        />
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
    );
  }
);

OTPInput.displayName = "OTPInput";

const styles = StyleSheet.create({
  wrap: { alignItems: "center" },
  row: { flexDirection: "row", gap: 8, marginBottom: 16 },
  box: {
    width: 48,
    height: 56,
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
  char: {
    width: 48,
    height: 56,
    textAlign: "center",
    fontSize: 22,
    fontWeight: "700",
    color: "#0f172a",
    fontFamily: typography.fontFamilyBold,
  },
  hidden: { position: "absolute", width: 1, height: 1, opacity: 0 },
  error: {
    fontSize: 11,
    color: "#e11d48",
    fontWeight: "600",
    fontFamily: typography.fontFamilySemibold,
    textAlign: "center",
  },
});