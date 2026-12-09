import { Stack, useIsFocused, useRouter } from "expo-router";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { ArrowLeft } from "lucide-react-native";
import { RequireKyc } from "@/components/wallet/RequireKyc";
import { colors, spacing, typography } from "@/constants/theme";

export const unstable_settings = { initialRouteName: "index" };

export default function TransferLayout() {
  const router = useRouter();
  const isFocused = useIsFocused();

  return (
    <Stack
      screenOptions={{ headerShown: false, contentStyle: styles.screen }}
      layout={({ children }) => (
        <View style={styles.screen}>
          <Pressable
            accessibilityRole="button"
            onPress={() => router.canGoBack() ? router.back() : router.replace("/wallet")}
            style={styles.back}
          >
            <ArrowLeft size={16} color={colors.textSecondary} />
            <Text style={styles.backText}>Back</Text>
          </Pressable>
          {isFocused && <RequireKyc>{children}</RequireKyc>}
        </View>
      )}
    />
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.background },
  back: {
    alignSelf: "flex-start", flexDirection: "row", alignItems: "center", gap: spacing.sm,
    paddingHorizontal: spacing.xl, minHeight: 44,
  },
  backText: { fontFamily: typography.fontFamilySemibold, color: colors.textSecondary },
});
