import { useState } from "react";
import { View, Text, TouchableOpacity } from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { Send, Download, Plus, Eye, EyeOff } from "lucide-react-native";
import { typography } from "@/constants/theme";

interface Props {
  totalBalance: number;
  onSend?: () => void;
  onReceive?: () => void;
  onTopUp?: () => void;
}

function formatNaira(amount: number) {
  return `₦${(amount ?? 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export const BalanceCard = ({
  totalBalance,
  onSend,
  onReceive,
  onTopUp,
}: Props) => {
  const [hidden, setHidden] = useState(false);

  return (
    <LinearGradient
      colors={["#4f46e5", "#4338ca"]}
      start={{ x: 0, y: 0 }}
      end={{ x: 1, y: 1 }}
      style={{
        borderRadius: 28,
        padding: 24,
        gap: 24,
        marginHorizontal: 16,
        shadowColor: "#4338ca",
        shadowOffset: { width: 0, height: 8 },
        shadowOpacity: 0.25,
        shadowRadius: 16,
        elevation: 6,
      }}
    >
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between" }}>
          <Text
            style={{
              color: "#c7d2fe",
              fontFamily: typography.fontFamilySemibold,
              fontSize: 12,
              textTransform: "uppercase",
              letterSpacing: 1,
            }}
          >
            Available Balance
          </Text>
          <TouchableOpacity
            onPress={() => setHidden((v) => !v)}
            hitSlop={8}
            style={{
              width: 28,
              height: 28,
              borderRadius: 14,
              backgroundColor: "rgba(255,255,255,0.12)",
              alignItems: "center",
              justifyContent: "center",
              
            }}
          >
            {hidden ? (
              <EyeOff size={14} color="#c7d2fe" />
            ) : (
              <Eye size={14} color="#c7d2fe" />
            )}
          </TouchableOpacity>
        </View>
        <Text
          style={{
            color: "#fff",
            fontFamily: typography.headingFont,
            fontSize: 36,
            letterSpacing: -0.5,
          }}
        >
          {hidden ? "₦ • • • • • •" : formatNaira(totalBalance)}
        </Text>
      </View>

      <View style={{ flexDirection: "row", gap: 12 }}>
        {[
          { icon: Send, label: "Send", onPress: onSend },
          { icon: Download, label: "Receive", onPress: onReceive },
          { icon: Plus, label: "Top Up", onPress: onTopUp },
        ].map(({ icon: Icon, label, onPress }) => (
          <TouchableOpacity
            key={label}
            onPress={onPress}
            activeOpacity={0.8}
            style={{
              flex: 1,
              backgroundColor: "rgba(255,255,255,0.12)",
              borderRadius: 16,
              paddingVertical: 14,
              alignItems: "center",
              gap: 6,
              borderWidth: 1,
              borderColor: "rgba(255,255,255,0.1)",
            }}
          >
            <Icon size={18} color="#fff" />
            <Text style={{ color: "#fff", fontFamily: typography.fontFamilySemibold, fontSize: 12 }}>
              {label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>
    </LinearGradient>
  );
};

export default BalanceCard;