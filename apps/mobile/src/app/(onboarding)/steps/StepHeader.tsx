import { View, Text } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { typography } from "@/constants/theme";

interface StepHeaderProps {
  step: number;
  total: number;
  title: string;
  subtitle: string;
}

export function StepHeader({ step, total, title, subtitle }: StepHeaderProps) {
  const insets = useSafeAreaInsets();

  return (
    <View style={{ paddingTop: insets.top + 24 }}>
      <View
        style={{
          marginBottom: 16,
          flexDirection: "row",
          alignItems: "center",
          gap: 10,
        }}
      >
        <Text
          style={{
            fontSize: 11,
            fontWeight: "700",
            textTransform: "uppercase",
            letterSpacing: 0.6,
            color: "#64748b",
            fontFamily: typography.fontFamilyBold,
          }}
        >
          Step {step} of {total}
        </Text>
        <View style={{ flex: 1, height: 6, backgroundColor: "#f1f5f9", borderRadius: 999, overflow: "hidden" }}>
          <View
            style={{
              width: `${(step / total) * 100}%`,
              height: "100%",
              backgroundColor: "#7c3aed",
              borderRadius: 999,
            }}
          />
        </View>
      </View>
      <Text
        style={{
          fontSize: 24,
          fontWeight: "800",
          color: "#0f172a",
          marginBottom: 6,
          fontFamily: typography.headingFont,
        }}
      >
        {title}
      </Text>
      <Text
        style={{
          fontSize: 14,
          color: "#64748b",
          fontWeight: "500",
          fontFamily: typography.fontFamily,
        }}
      >
        {subtitle}
      </Text>
    </View>
  );
}

export default StepHeader;