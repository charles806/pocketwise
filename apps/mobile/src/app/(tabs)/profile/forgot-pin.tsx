import { useState } from "react";
import {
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
import { ArrowLeft, LockKeyhole, Mail, MessageSquareText } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { OTPInput } from "@/components/ui/OTPInput";
import { useToast } from "@/context/ToastContext";
import { ApiError, authApi } from "@/services/api";
import { colors, radius, spacing, typography } from "@/constants/theme";

type Step = "email" | "otp" | "reset";

export default function ForgotPinScreen() {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const { toast } = useToast();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [token, setToken] = useState("");
  const [newPin, setNewPin] = useState("");
  const [confirmPin, setConfirmPin] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const normalizedEmail = email.trim().toLowerCase();

  const requestCode = async () => {
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
      setError("Enter a valid email address.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await authApi.requestPinResetByEmail(normalizedEmail);
      setStep("otp");
      setOtp("");
      toast("If an account exists, a reset code has been sent to your email.", {
        title: "Check your email",
      });
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't request a reset code.");
    } finally {
      setBusy(false);
    }
  };

  const verifyCode = async () => {
    if (otp.length !== 6) {
      setError("Enter the 6-digit code from your email.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      const verified = await authApi.verifyPinEmailOtp(normalizedEmail, otp);
      setToken(verified.token);
      setStep("reset");
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't verify that code.");
    } finally {
      setBusy(false);
    }
  };

  const resetPin = async () => {
    if (!/^\d{4}$/.test(newPin) || !/^\d{4}$/.test(confirmPin)) {
      setError("Enter and confirm a 4-digit PIN.");
      return;
    }
    if (newPin !== confirmPin) {
      setError("The PINs don't match.");
      return;
    }

    setBusy(true);
    setError("");
    try {
      await authApi.resetPinByEmail({
        email: normalizedEmail,
        token,
        newPin,
        confirmPin,
      });
      toast("Your transfer PIN has been reset.", { title: "PIN updated" });
      router.back();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Couldn't reset your PIN.");
    } finally {
      setBusy(false);
    }
  };

  const stepTitle =
    step === "email" ? "Forgot PIN?" : step === "otp" ? "Check your email" : "Choose a new PIN";
  const stepDescription =
    step === "email"
      ? "We’ll email you a one-time code to verify your account."
      : step === "otp"
        ? `Enter the 6-digit code sent to ${normalizedEmail}.`
        : "Set a new 4-digit transfer PIN for your account.";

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
          onPress={() => (step === "email" ? router.back() : setStep(step === "reset" ? "otp" : "email"))}
          style={styles.back}
        >
          <ArrowLeft size={18} color={colors.textSecondary} />
          <Text style={styles.backText}>{step === "email" ? "Back" : "Previous step"}</Text>
        </Pressable>

        <View style={styles.card}>
          <View style={styles.icon}>
            {step === "email" ? (
              <Mail size={24} color={colors.primary} />
            ) : step === "otp" ? (
              <MessageSquareText size={24} color={colors.primary} />
            ) : (
              <LockKeyhole size={24} color={colors.primary} />
            )}
          </View>
          <Text style={styles.title}>{stepTitle}</Text>
          <Text style={styles.subtitle}>{stepDescription}</Text>

          {step === "email" ? (
            <View style={styles.fields}>
              <FormField
                label="Email address"
                value={email}
                onChangeText={(value) => {
                  setEmail(value);
                  setError("");
                }}
                placeholder="you@example.com"
                keyboardType="email-address"
                autoCapitalize="none"
                autoComplete="email"
                textContentType="emailAddress"
              />
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <Button
                title="Send reset code"
                onPress={() => void requestCode()}
                loading={busy}
                disabled={!email.trim() || busy}
              />
            </View>
          ) : step === "otp" ? (
            <View style={styles.fields}>
              <OTPInput
                value={otp}
                onChangeText={(value) => {
                  setOtp(value);
                  setError("");
                }}
                error={error}
              />
              <Button
                title="Verify code"
                onPress={() => void verifyCode()}
                loading={busy}
                disabled={otp.length !== 6 || busy}
              />
              <Button
                title="Resend code"
                variant="ghost"
                size="md"
                onPress={() => void requestCode()}
                loading={busy}
                disabled={busy}
              />
            </View>
          ) : (
            <View style={styles.fields}>
              <FormField
                label="New PIN"
                value={newPin}
                onChangeText={(value) => {
                  setNewPin(value.replace(/\D/g, "").slice(0, 4));
                  setError("");
                }}
                placeholder="4 digits"
                keyboardType="number-pad"
                secureTextEntry
                maxLength={4}
                autoComplete="new-password"
              />
              <FormField
                label="Confirm new PIN"
                value={confirmPin}
                onChangeText={(value) => {
                  setConfirmPin(value.replace(/\D/g, "").slice(0, 4));
                  setError("");
                }}
                placeholder="Enter PIN again"
                keyboardType="number-pad"
                secureTextEntry
                maxLength={4}
                autoComplete="new-password"
              />
              {error ? <Text style={styles.error}>{error}</Text> : null}
              <Button
                title="Reset PIN"
                onPress={() => void resetPin()}
                loading={busy}
                disabled={newPin.length !== 4 || confirmPin.length !== 4 || busy}
              />
            </View>
          )}
        </View>

        <View style={styles.comingSoon}>
          <MessageSquareText size={18} color={colors.muted2} />
          <View style={styles.comingSoonText}>
            <Text style={styles.comingSoonTitle}>Phone PIN reset</Text>
            <Text style={styles.comingSoonSubtitle}>
              Phone recovery is currently unavailable.
            </Text>
          </View>
          <Text style={styles.comingSoonBadge}>Coming soon</Text>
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
    width: 52,
    height: 52,
    borderRadius: 16,
    backgroundColor: colors.primaryLight,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
    marginBottom: spacing.xs,
  },
  title: {
    fontFamily: typography.headingFont,
    fontSize: 22,
    color: colors.text,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: typography.fontFamily,
    color: colors.muted,
    fontSize: 13,
    lineHeight: 19,
    textAlign: "center",
    marginBottom: spacing.sm,
  },
  fields: { gap: spacing.md },
  error: {
    color: colors.dangerText,
    fontFamily: typography.fontFamilyMedium,
    fontSize: 12,
    textAlign: "center",
  },
  comingSoon: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.lg,
    opacity: 0.75,
  },
  comingSoonText: { flex: 1, gap: 2 },
  comingSoonTitle: { fontFamily: typography.fontFamilySemibold, fontSize: 13, color: colors.textSecondary },
  comingSoonSubtitle: { fontFamily: typography.fontFamily, fontSize: 11, color: colors.muted },
  comingSoonBadge: {
    fontFamily: typography.fontFamilySemibold,
    fontSize: 10,
    color: colors.muted,
    backgroundColor: colors.borderLight,
    borderRadius: radius.full,
    overflow: "hidden",
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
  },
});
