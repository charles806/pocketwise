import React, { type ComponentRef, type ReactNode, type Ref } from "react";
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  type TextInputProps,
} from "react-native";
import { colors, radius, typography } from "@/constants/theme";

interface FormFieldProps extends TextInputProps {
  label?: string;
  labelAccessory?: ReactNode;
  error?: string;
  hint?: string;
  left?: ReactNode;
  right?: ReactNode;
  inputRef?: Ref<ComponentRef<typeof TextInput>>;
  containerStyle?: object;
}

export type { FormFieldProps };

export function FormField({
  label,
  labelAccessory,
  error,
  hint,
  left,
  right,
  inputRef,
  containerStyle,
  style,
  multiline,
  ...rest
}: FormFieldProps) {
  const hasError = Boolean(error);
  return (
    <View style={[{ gap: 6 }, containerStyle]}>
      {label || labelAccessory ? (
        <View
          style={[
            styles.labelRow,
            labelAccessory ? styles.labelRowWithAccessory : null,
          ]}
        >
          {label ? <Text style={styles.label}>{label}</Text> : <View />}
          {labelAccessory}
        </View>
      ) : null}
      <View
        style={[
          styles.inputWrap,
          hasError && styles.inputWrapError,
          left ? styles.inputWrapWithSide : null,
        ]}
      >
        {left}
        <TextInput
          ref={inputRef}
          placeholderTextColor={colors.muted2}
          multiline={multiline}
          style={[
            styles.input,
            left ? styles.inputWithSide : null,
            right ? styles.inputWithRight : null,
            multiline && styles.inputMultiline,
            style,
          ]}
          {...rest}
        />
        {right}
      </View>
      {hasError ? <Text style={styles.errorText}>{error}</Text> : null}
      {!hasError && hint ? <Text style={styles.hintText}>{hint}</Text> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  label: {
    fontSize: 12,
    fontWeight: "600",
    color: "#334155",
    fontFamily: typography.fontFamilySemibold,
  },
  labelRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
  },
  labelRowWithAccessory: { minHeight: 28 },
  inputWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.inputBg,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: 16,
  },
  inputWrapError: { borderColor: colors.danger },
  inputWrapWithSide: { paddingHorizontal: 12 },
  input: {
    flex: 1,
    paddingVertical: 14,
    fontSize: 15,
    color: colors.text,
    fontFamily: typography.fontFamily,
  },
  inputWithSide: { paddingHorizontal: 4 },
  inputWithRight: { paddingRight: 4 },
  inputMultiline: { textAlignVertical: "top", paddingVertical: 12, minHeight: 96 },
  errorText: {
    fontSize: 11,
    color: colors.danger,
    fontWeight: "600",
    fontFamily: typography.fontFamilySemibold,
  },
  hintText: {
    fontSize: 11,
    color: colors.muted2,
    fontWeight: "500",
    fontFamily: typography.fontFamilyMedium,
  },
});