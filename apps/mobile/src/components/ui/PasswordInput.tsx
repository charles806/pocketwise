import React, { useState } from "react";
import { Pressable } from "react-native";
import { Eye, EyeOff } from "lucide-react-native";
import { FormField, type FormFieldProps } from "./FormField";
import { colors } from "@/constants/theme";

export function PasswordInput(props: Omit<FormFieldProps, "right">) {
  const [visible, setVisible] = useState(false);
  return (
    <FormField
      {...props}
      autoCapitalize="none"
      autoCorrect={false}
      secureTextEntry={!visible}
      right={
        <Pressable onPress={() => setVisible((v) => !v)} hitSlop={8}>
          {visible ? (
            <EyeOff size={20} color={colors.muted2} />
          ) : (
            <Eye size={20} color={colors.muted2} />
          )}
        </Pressable>
      }
    />
  );
}