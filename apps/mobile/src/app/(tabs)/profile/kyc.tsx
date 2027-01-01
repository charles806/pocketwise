import { useState } from "react";
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle, ShieldCheck } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { SelectSheet } from "@/components/ui/SelectSheet";
import { useAuth } from "@/context/AuthContext";
import { useToast } from "@/context/ToastContext";
import { ApiError, kycApi } from "@/services/api";
import { colors, radius, spacing, typography } from "@/constants/theme";

type Gender = "Male" | "Female";

export default function KycScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { user, refreshUser } = useAuth();
  const { toast } = useToast();
  const statusQuery = useQuery({
    queryKey: ["kyc-status", user?.id],
    queryFn: () => kycApi.getStatus(),
    enabled: Boolean(user?.id),
    retry: false,
  });
  const status = statusQuery.data;
  const [dateOfBirth, setDateOfBirth] = useState(
    user?.dateOfBirth?.slice(0, 10) ?? "",
  );
  const [bvn, setBvn] = useState("");
  const [gender, setGender] = useState<Gender | "">("");
  const [submitting, setSubmitting] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  const refreshStatus = async () => {
    setError("");
    const result = await statusQuery.refetch();
    await refreshUser();
    setPending((current) =>
      result.data ? result.data.verificationStatus === "pending" : current,
    );
  };

  const handleSubmit = async () => {
    if (!/^\d{11}$/.test(bvn)) {
      setError("Enter your 11-digit BVN.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateOfBirth) || Number.isNaN(Date.parse(dateOfBirth))) {
      setError("Enter your date of birth as YYYY-MM-DD.");
      return;
    }
    if (!gender) {
      setError("Select your gender.");
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const submission = await kycApi.verify({ bvn, dateOfBirth, gender });
      const refreshedStatus = await statusQuery.refetch();
      await refreshUser();
      const verified =
        (submission?.kycTier ?? 0) >= 1 ||
        (refreshedStatus.data?.kycTier ?? 0) >= 1;
      setPending(
        !verified &&
          (submission === null ||
            refreshedStatus.data?.verificationStatus === "pending"),
      );
      setBvn("");
      if (verified) {
        toast("Tier 1 is verified. Transfers are enabled.", {
          title: "Identity verified",
        });
      } else {
        toast("Transfers unlock after your BVN is approved.", {
          title: "Verification submitted",
        });
      }
    } catch (submitError) {
      setError(
        submitError instanceof ApiError
          ? submitError.message
          : "Couldn't submit your verification. Try again.",
      );
    } finally {
      setSubmitting(false);
    }
  };

  const verified = Math.max(status?.kycTier ?? 0, user?.kycTier ?? 0) >= 1;
  const isPending = pending || status?.verificationStatus === "pending";
  const loadingStatus = statusQuery.isLoading;
  const statusError = statusQuery.isError
    ? statusQuery.error instanceof ApiError
      ? statusQuery.error.message
      : "Couldn't load your verification status."
    : "";

  return (
    <KeyboardAvoidingView
      style={[styles.page, { paddingTop: insets.top }]}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
        <Pressable
          accessibilityRole="button"
          onPress={() => router.back()}
          style={styles.back}
        >
          <ArrowLeft size={18} color={colors.textSecondary} />
          <Text style={styles.backText}>Back to profile</Text>
        </Pressable>

        <View style={styles.card}>
          <View style={styles.icon}>
            {verified ? (
              <CheckCircle size={25} color={colors.success} />
            ) : (
              <ShieldCheck size={25} color={colors.primary} />
            )}
          </View>
          <Text style={styles.title}>Identity verification</Text>
          <Text style={styles.subtitle}>
            Tier 1 verification is required before you can send transfers.
          </Text>

          {loadingStatus ? (
            <ActivityIndicator color={colors.primary} style={styles.loader} />
          ) : verified ? (
            <View style={styles.verified}>
              <CheckCircle size={20} color={colors.success} />
              <View style={styles.verifiedText}>
                <Text style={styles.verifiedTitle}>Tier 1 verified</Text>
                <Text style={styles.helper}>
                  Your identity is verified and transfers are enabled.
                </Text>
              </View>
            </View>
          ) : isPending ? (
            <View style={styles.pending}>
              <Text style={styles.pendingTitle}>Verification pending</Text>
              <Text style={styles.helper}>
                Your BVN is being reviewed. Transfers unlock after Tier 1 is approved.
              </Text>
              <Button
                title="Check status"
                size="md"
                variant="secondary"
                onPress={refreshStatus}
                loading={loadingStatus}
              />
            </View>
          ) : (
            <View style={styles.form}>
              <FormField
                label="BVN"
                value={bvn}
                onChangeText={(value) => {
                  setBvn(value.replace(/\D/g, "").slice(0, 11));
                  setError("");
                }}
                placeholder="11-digit BVN"
                keyboardType="number-pad"
                maxLength={11}
                secureTextEntry
                autoComplete="off"
                textContentType="none"
              />
              <Text style={styles.helper}>
                Your BVN is sent securely to our identity-verification provider.
              </Text>
              <FormField
                label="Date of birth"
                value={dateOfBirth}
                onChangeText={(value) => {
                  setDateOfBirth(value);
                  setError("");
                }}
                placeholder="YYYY-MM-DD"
                keyboardType="numbers-and-punctuation"
                autoComplete="birthdate-full"
              />
              <View style={styles.field}>
                <Text style={styles.label}>Gender</Text>
                <SelectSheet
                  title="Select gender"
                  value={gender}
                  options={[
                    { label: "Female", value: "Female" },
                    { label: "Male", value: "Male" },
                  ]}
                  placeholder="Select gender"
                  onSelect={(value) => {
                    setGender(value as Gender);
                    setError("");
                  }}
                />
              </View>
              {error ? <Text style={styles.error}>{error}</Text> : null}
              {!error && statusError ? <Text style={styles.error}>{statusError}</Text> : null}
              <Button
                title="Submit BVN verification"
                onPress={() => void handleSubmit()}
                loading={submitting}
                disabled={submitting || bvn.length !== 11 || !dateOfBirth || !gender}
              />
            </View>
          )}

          {!loadingStatus && error && verified ? (
            <Text style={styles.error}>{error}</Text>
          ) : null}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.lg },
  back: { flexDirection: "row", alignItems: "center", gap: spacing.sm, minHeight: 40 },
  backText: { fontFamily: typography.fontFamilyMedium, color: colors.textSecondary, fontSize: 13 },
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.xl,
    gap: spacing.md,
  },
  icon: {
    width: 54,
    height: 54,
    borderRadius: 17,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  title: { fontFamily: typography.headingFont, fontSize: 22, color: colors.text, textAlign: "center" },
  subtitle: {
    fontFamily: typography.fontFamily,
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  loader: { marginVertical: spacing.xl },
  form: { gap: spacing.md },
  field: { gap: spacing.sm },
  label: { fontFamily: typography.fontFamilySemibold, fontSize: 12, color: colors.textSecondary },
  helper: { fontFamily: typography.fontFamily, fontSize: 12, color: colors.muted, lineHeight: 18 },
  error: {
    color: colors.dangerText,
    backgroundColor: colors.dangerLight,
    borderColor: colors.dangerBorder,
    borderWidth: 1,
    borderRadius: radius.md,
    padding: spacing.md,
    fontFamily: typography.fontFamilyMedium,
    fontSize: 12,
    overflow: "hidden",
  },
  verified: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.successBorder,
    backgroundColor: colors.successLight,
    padding: spacing.lg,
  },
  verifiedText: { flex: 1, gap: spacing.xs },
  verifiedTitle: { fontFamily: typography.fontFamilySemibold, color: colors.success, fontSize: 14 },
  pending: { gap: spacing.md },
  pendingTitle: { fontFamily: typography.fontFamilySemibold, color: colors.text, fontSize: 15 },
});
