import { StyleSheet, useWindowDimensions, View } from "react-native";
import { Tabs } from "expo-router";
import { PlatformPressable } from "expo-router/react-navigation";
import { StatusBar } from "expo-status-bar";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { WalletHeader } from "@/components/wallet/Header";
import { dashboardTabs } from "@/constants/navigation";
import { breakpoints, colors, spacing, typography } from "@/constants/theme";

const standaloneScreens = [
  "profile/change-pin",
  "profile/forgot-pin",
  "profile/kyc",
];
const iconSize = 20;
const labelLineHeight = 15;

export default function TabsLayout() {
  const insets = useSafeAreaInsets();
  const { width, fontScale } = useWindowDimensions();
  const contentHeight = iconSize + spacing.xs + Math.ceil(labelLineHeight * fontScale);
  const barHeight = 1 + spacing.sm * 2 + contentHeight + insets.bottom;

  return (
    <Tabs
      layout={({ state, children }) => (
        <View style={styles.layout}>
          <StatusBar style="dark" />
          {!standaloneScreens.includes(state.routes[state.index].name) && <WalletHeader />}
          {children}
        </View>
      )}
      screenOptions={{
        headerShown: false,
        lazy: false,
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: "#6a7282",
        tabBarLabelPosition: "below-icon",
        tabBarAllowFontScaling: true,
        tabBarIconStyle: styles.icon,
        tabBarLabelStyle: styles.label,
        tabBarStyle: width >= breakpoints.md ? styles.hidden : [styles.bar, { height: barHeight }],
        tabBarButton: ({ style, ...props }) => (
          <PlatformPressable {...props} style={[style, styles.button]} />
        ),
      }}
    >
      {dashboardTabs.map(({ route, label, icon: Icon }) => (
        <Tabs.Screen
          key={route}
          name={`${route}/index`}
          options={{
            title: label,
            tabBarAccessibilityLabel: label,
            tabBarIcon: ({ color }) => <Icon color={(color ?? "#6a7282") as string} size={iconSize} />,
          }}
        />
      ))}
      <Tabs.Screen name="notifications/index" options={{ href: null, title: "Notifications" }} />
      <Tabs.Screen name="profile/index" options={{ href: null, title: "Profile" }} />
      <Tabs.Screen name="goals/create" options={{ href: null }} />
      <Tabs.Screen name="wallet/transfer" options={{ href: null, title: "Send Money" }} />
      {standaloneScreens.map((name) => (
        <Tabs.Screen key={name} name={name} options={{ href: null, tabBarStyle: styles.hidden }} />
      ))}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  layout: { flex: 1 },
  hidden: { display: "none" },
  bar: {
    backgroundColor: colors.surface,
    borderTopWidth: 1,
    borderTopColor: "#e5e7eb",
    elevation: 0,
    shadowOpacity: 0,
  },
  button: { padding: 0, justifyContent: "center", gap: spacing.xs },
  icon: { width: iconSize, height: iconSize },
  label: {
    fontFamily: typography.fontFamily,
    fontWeight: "400",
    fontSize: 10,
    lineHeight: labelLineHeight,
    includeFontPadding: false,
  },
});
