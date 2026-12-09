import { Pressable, StyleSheet, Text, useWindowDimensions, View } from "react-native";
import { StatusBar } from "expo-status-bar";
import { SafeAreaView } from "react-native-safe-area-context";
import { usePathname, useRouter } from "expo-router";
import { Bell, History, House, Settings, Target } from "lucide-react-native";
import { Avatar } from "@/components/ui/Avatar";
import { breakpoints, colors, typography } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";
import { useUnreadNotificationCount } from "@/hooks/useNotifications";
import { greeting } from "@/utils/format";

const destinations = [
  { label: "Home", path: "/wallet", icon: House },
  { label: "History", path: "/transactions", icon: History },
  { label: "Goals", path: "/goals", icon: Target },
] as const;

const iconColor = "#4a5565";

export const WalletHeader = () => {
  const router = useRouter();
  const pathname = usePathname();
  const { width } = useWindowDimensions();
  const { user, accessToken } = useAuth();
  const unreadCount = useUnreadNotificationCount(accessToken);
  const roomy = width >= breakpoints.sm;
  const showNavLabels = width >= breakpoints.lg;

  return (
    <SafeAreaView edges={["top", "left", "right"]} style={styles.safeArea}>
      <StatusBar style="dark" />
      <View style={[styles.header, roomy && styles.roomyHeader]}>
        <View style={[styles.identity, roomy && styles.roomyIdentity]}>
          <Avatar uri={user?.profilePicture} firstName={user?.firstName} size={roomy ? 44 : 36} />
          <View style={styles.greetingBlock}>
            <Text numberOfLines={1} style={styles.greetingText}>{greeting()}</Text>
            <Text numberOfLines={1} style={styles.greetingName}>
              {user?.firstName ? `${user.firstName} ` : ""}👋
            </Text>
          </View>
        </View>

        {width >= breakpoints.md && (
          <View style={[styles.nav, showNavLabels && styles.labeledNav]}>
            {destinations.map(({ label, path, icon: Icon }) => {
              const selected = pathname === path;
              return (
                <Pressable
                  key={path}
                  accessibilityRole="tab"
                  accessibilityLabel={label}
                  accessibilityState={{ selected }}
                  hitSlop={4}
                  onPress={() => router.navigate(path)}
                  style={({ pressed }) => [styles.navButton, showNavLabels && styles.labeledButton, pressed && styles.pressed]}
                >
                  <Icon size={20} color={selected ? colors.primary : iconColor} />
                  {showNavLabels && <Text style={[styles.navLabel, selected && styles.selectedLabel]}>{label}</Text>}
                </Pressable>
              );
            })}
          </View>
        )}

        <View style={styles.headerActions}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
            hitSlop={4}
            onPress={() => router.navigate("/notifications")}
            style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
          >
            <Bell size={20} color={iconColor} />
            {unreadCount > 0 && (
              <View pointerEvents="none" style={styles.badge}>
                <Text maxFontSizeMultiplier={1} style={styles.badgeText}>{unreadCount > 9 ? "9+" : unreadCount}</Text>
              </View>
            )}
          </Pressable>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Profile settings"
            hitSlop={4}
            onPress={() => router.navigate("/profile")}
            style={({ pressed }) => [styles.actionButton, pressed && styles.pressed]}
          >
            <Settings size={20} color={iconColor} />
          </Pressable>
        </View>
      </View>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  safeArea: { backgroundColor: colors.surface },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    gap: 8,
    minHeight: 64,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#e5e7eb",
  },
  roomyHeader: { minHeight: 80, paddingHorizontal: 24 },
  identity: { flexDirection: "row", alignItems: "center", flexShrink: 1, gap: 8 },
  roomyIdentity: { gap: 12 },
  greetingBlock: { flexShrink: 1 },
  greetingText: { fontFamily: typography.fontFamily, fontSize: 14, lineHeight: 20, color: "#6a7282" },
  greetingName: { fontFamily: "PlusJakartaSans_600SemiBold", fontSize: 16, lineHeight: 24, color: "#101828" },
  nav: { flexDirection: "row", alignItems: "center", gap: 12 },
  labeledNav: { gap: 16 },
  navButton: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    padding: 8,
    borderRadius: 12,
  },
  labeledButton: { paddingHorizontal: 12 },
  navLabel: { fontFamily: typography.fontFamilyMedium, fontSize: 14, color: "#364153" },
  selectedLabel: { color: colors.primary },
  headerActions: { flexDirection: "row", alignItems: "center", minHeight: 48, gap: 8 },
  actionButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: "#e5e7eb",
    alignItems: "center",
    justifyContent: "center",
    boxShadow: "0 1px 3px rgba(0, 0, 0, 0.1), 0 1px 2px -1px rgba(0, 0, 0, 0.1)",
  },
  pressed: { backgroundColor: "#f3f4f6", transform: [{ scale: 0.95 }] },
  badge: {
    position: "absolute",
    top: -4,
    right: -4,
    width: 20,
    height: 20,
    borderRadius: 10,
    backgroundColor: "#fb2c36",
    alignItems: "center",
    justifyContent: "center",
  },
  badgeText: { fontFamily: typography.fontFamilyBold, color: colors.surface, fontSize: 10 },
});

export default WalletHeader;
