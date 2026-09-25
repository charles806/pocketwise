import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Bell, Settings } from "lucide-react-native";
import { useAuth } from "@/context/AuthContext";
import { getApiUrl } from "@/services/api";
import { typography } from "@/constants/theme";
import { useState, useEffect } from "react";

const API_BASE = getApiUrl();

const getGreeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning,";
  if (hour < 18) return "Good afternoon,";
  return "Good evening,";
};

export const WalletHeader = () => {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { user, accessToken } = useAuth();
  const [unreadCount, setUnreadCount] = useState(0);

  useEffect(() => {
    if (!accessToken) return;
    fetch(`${API_BASE}/api/v1/notifications`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((body) => {
        const notifs = body?.data || [];
        setUnreadCount(notifs.filter((n: any) => !n.isRead).length);
      })
      .catch(() => {});
  }, [accessToken]);

  const greeting = getGreeting();
  const initial = user?.firstName?.charAt(0)?.toUpperCase() || "?";

  return (
    <View style={[styles.header, { height: insets.top + 73, paddingTop: insets.top }]}> 
      <StatusBar style="dark" />
      <View style={styles.headerLeft}>
        <View style={styles.avatar}>
          <Text style={styles.avatarText}>
            {initial}
          </Text>
        </View>
        <View style={styles.greetingBlock}>
          <Text style={styles.greetingText}>{greeting}</Text>
          <Text style={styles.greetingName}>
            {user?.firstName || "User"} 👋
          </Text>
        </View>
      </View>

      <View style={styles.headerActions}>
        <View>
          <TouchableOpacity
            onPress={() => router.push("/notifications" as any)}
            style={styles.actionButton}
            activeOpacity={0.8}
          >
            <Bell size={19} color="#475569" />
          </TouchableOpacity>
          {unreadCount > 0 && (
            <View
              style={styles.headerBadge}
            >
              <Text style={styles.headerBadgeText}>
                {unreadCount > 9 ? "9+" : unreadCount}
              </Text>
            </View>
          )}
        </View>
        <TouchableOpacity
          onPress={() => router.push("/profile" as any)}
          style={styles.actionButton}
          activeOpacity={0.8}
        >
          <Settings size={19} color="#475569" />
        </TouchableOpacity>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 16,
    backgroundColor: "#ffffff",
    borderBottomWidth: 1,
    borderBottomColor: "#e2e8f0",
  },
  headerLeft: { flexDirection: "row", alignItems: "center", gap: 10 },
  avatar: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#4f46e5",
    alignItems: "center",
    justifyContent: "center",
  },
  avatarText: { fontFamily: typography.fontFamilyBold, color: "#ffffff", fontSize: 15 },
  greetingBlock: { gap: 1 },
  greetingText: { fontFamily: typography.fontFamily, fontSize: 13, lineHeight: 18, color: "#64748b" },
  greetingName: { fontFamily: typography.headingFont, fontSize: 20, lineHeight: 25, color: "#111827" },
  headerActions: { flexDirection: "row", alignItems: "center", gap: 8 },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#ffffff",
    borderWidth: 1,
    borderColor: "#e2e8f0",
    alignItems: "center",
    justifyContent: "center",
  },
  headerBadge: {
    position: "absolute",
    top: -2,
    right: -2,
    minWidth: 18,
    height: 18,
    borderRadius: 9,
    backgroundColor: "#ef4444",
    alignItems: "center",
    justifyContent: "center",
    paddingHorizontal: 3,
  },
  headerBadgeText: { fontFamily: typography.fontFamilyBold, color: "#ffffff", fontSize: 9 },
});

export default WalletHeader;