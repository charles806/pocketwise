import { useEffect, type PropsWithChildren } from "react";
import { Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { Redirect, useRouter } from "expo-router";
import { useMutation } from "@tanstack/react-query";
import { ShieldAlert } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState, LoadingState } from "@/components/ui/EmptyState";
import { colors, spacing } from "@/constants/theme";
import { useAuth } from "@/context/AuthContext";

export function RequireKyc({ children }: PropsWithChildren) {
  const router = useRouter();
  const { user, accessToken, isLoading, refreshUser } = useAuth();
  const { mutate: checkStatus, isIdle, isPending } = useMutation({ mutationFn: refreshUser });
  const needsTier = !!user && !!accessToken && user.kycTier == null;

  useEffect(() => {
    if (!isLoading && needsTier) checkStatus();
  }, [isLoading, needsTier, user?.id, checkStatus]);

  if (isLoading || (needsTier && (isIdle || isPending))) {
    return <LoadingState text="Checking verification status…" />;
  }
  if (!user || !accessToken) return <Redirect href="/login" />;
  if ((user.kycTier ?? 0) >= 1) return <>{children}</>;

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <Card style={styles.card}>
        <EmptyState
          icon={<ShieldAlert size={32} color={colors.warning} />}
          title={needsTier ? "Verification status unavailable" : "Verify Your Identity"}
          subtitle={needsTier
            ? "Check your connection and try again."
            : "You need to verify your identity before you can send money. If you’ve already verified, check your status below."}
          action={
            <View style={styles.actions}>
              <Button
                title={needsTier ? "Try again" : "Check verification status"}
                size="md"
                onPress={() => checkStatus()}
                loading={isPending}
              />
              <Pressable
                accessibilityRole="link"
                onPress={() => router.push("/profile/kyc")}
                style={styles.kycLink}
              >
                <Text style={styles.kycLinkText}>Complete your KYC here</Text>
              </Pressable>
            </View>
          }
        />
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { flexGrow: 1, justifyContent: "center", alignItems: "center", padding: spacing.lg },
  card: { width: "100%", maxWidth: 420, paddingHorizontal: 0 },
  actions: { alignItems: "center", gap: spacing.md },
  kycLink: { padding: spacing.sm },
  kycLinkText: {
    color: colors.primary,
    textDecorationLine: "underline",
    fontSize: 13,
  },
});
