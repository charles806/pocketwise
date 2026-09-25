import { View, Text } from "react-native";
import { typography } from "@/constants/theme";

interface SpendingItemProps {
  label: string;
  amount: string;
  progress: number;
  color: string;
}

const SpendingItem = ({ label, amount, progress, color }: SpendingItemProps) => (
  <View style={{ gap: 8 }}>
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
      <Text style={{ fontFamily: typography.fontFamilySemibold, fontSize: 15, color: "#0f172a" }}>
        {label}
      </Text>
      <Text style={{ fontFamily: typography.fontFamilyMedium, fontSize: 14, color: "#94a3b8" }}>
        {amount}
      </Text>
    </View>
    <View style={{ height: 6, backgroundColor: "#f1f5f9", borderRadius: 999, overflow: "hidden" }}>
      <View style={{ height: "100%", borderRadius: 999, backgroundColor: color, width: `${progress}%` }} />
    </View>
  </View>
);

export const SpendingOverview = () => (
  <View
    style={{
      backgroundColor: "#fff",
      borderRadius: 24,
      padding: 20,
      borderWidth: 1,
      borderColor: "#f1f5f9",
      marginHorizontal: 16,
      shadowColor: "#0f172a",
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.04,
      shadowRadius: 8,
      elevation: 1,
    }}
  >
    <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 20 }}>
      <Text style={{ fontFamily: typography.headingFont, fontSize: 20, color: "#0f172a" }}>
        Spending Overview
      </Text>
      <Text style={{ fontFamily: typography.fontFamilyMedium, fontSize: 13, color: "#94a3b8" }}>
        This Week
      </Text>
    </View>
    <View style={{ gap: 18 }}>
      <SpendingItem label="Food & Drinks" amount="₦15,700" progress={75} color="#6366f1" />
      <SpendingItem label="Transport" amount="₦8,200" progress={40} color="#10b981" />
      <SpendingItem label="Airtime & Data" amount="₦5,000" progress={25} color="#f59e0b" />
      <SpendingItem label="Shopping" amount="₦5,500" progress={30} color="#f43f5e" />
    </View>
  </View>
);

export default SpendingOverview;