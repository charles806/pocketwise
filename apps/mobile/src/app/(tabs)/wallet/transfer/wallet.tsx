import { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle, Eye, EyeOff } from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField } from "@/components/ui/FormField";
import { SelectSheet } from "@/components/ui/SelectSheet";
import { useAuth } from "@/context/AuthContext";
import { useWallet } from "@/hooks/useWallet";
import { ApiError, walletApi } from "@/services/api";
import type { TransferResult, WalletType } from "@/types";
import { formatNaira } from "@/utils/format";
import { colors, radius, spacing, typography, walletMeta } from "@/constants/theme";

type Step = "form" | "review" | "success";

const WALLET_TYPES: WalletType[] = ["spend", "savings", "emergency", "flex"];

function destinationsFor(fromType: WalletType): WalletType[] {
  if (fromType === "emergency") return ["spend"];
  return WALLET_TYPES.filter((type) => type !== fromType);
}

function walletLabel(type: WalletType) {
  return walletMeta[type].label;
}

export default function InterWalletTransferScreen() {
  const { accessToken, user } = useAuth();
  const { data: walletData, isLoading, isError, refetch } = useWallet(accessToken);
  const queryClient = useQueryClient();
  const [step, setStep] = useState<Step>("form");
  const [fromType, setFromType] = useState<WalletType>("spend");
  const [toType, setToType] = useState<WalletType>("flex");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<TransferResult | null>(null);

  const walletByType = useMemo(
    () => new Map(walletData?.wallets.map((wallet) => [wallet.type, wallet]) ?? []),
    [walletData?.wallets],
  );
  const sourceWallet = walletByType.get(fromType);
  const destinationTypes = destinationsFor(fromType);
  const numericAmount = Number(amount) || 0;
  const fromOptions = WALLET_TYPES.filter((type) => type !== "savings").map((type) => ({
    value: type,
    label: `${walletLabel(type)} · ${formatNaira(walletByType.get(type)?.balance ?? 0)}`,
  }));
  const toOptions = destinationTypes.map((type) => ({
    value: type,
    label: `${walletLabel(type)} · ${formatNaira(walletByType.get(type)?.balance ?? 0)}`,
  }));

  const changeSource = (value: string) => {
    const nextFrom = value as WalletType;
    const nextDestinations = destinationsFor(nextFrom);
    setFromType(nextFrom);
    if (!nextDestinations.includes(toType)) setToType(nextDestinations[0]);
    setError("");
  };

  const continueToReview = () => {
    if (numericAmount < 1000) {
      setError("The minimum transfer amount is ₦1,000.");
      return;
    }
    if (sourceWallet && numericAmount > sourceWallet.balance) {
      setError("There isn't enough money in the selected wallet.");
      return;
    }
    if (fromType === "emergency" && !reason.trim()) {
      setError("Enter a reason for transferring from your Emergency wallet.");
      return;
    }
    setError("");
    setStep("review");
  };

  const confirmTransfer = async () => {
    if (pin.length !== 4) {
      setError("Enter your 4-digit transfer PIN to continue.");
      return;
    }
    setSending(true);
    setError("");
    try {
      const transfer = await walletApi.internalTransfer({
        fromType,
        toType,
        amount: numericAmount,
        reason: reason.trim() || undefined,
        pin,
      });
      setResult(transfer);
      setStep("success");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["wallet"] }),
        queryClient.invalidateQueries({ queryKey: ["transactions", user?.id] }),
        queryClient.invalidateQueries({ queryKey: ["spending-overview", user?.id] }),
      ]);
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Transfer failed. Try again.");
    } finally {
      setSending(false);
    }
  };

  if (isLoading) {
    return (
      <View style={styles.loading}>
        <ActivityIndicator color={colors.primary} />
        <Text style={styles.helper}>Loading your wallets…</Text>
      </View>
    );
  }

  if (isError || !walletData) {
    return (
      <EmptyState
        title="Wallet unavailable"
        subtitle={accessToken ? "Check your connection and try again." : "Sign in to view your wallets."}
        action={
          accessToken
            ? <Button title="Try again" size="md" onPress={() => void refetch()} />
            : undefined
        }
      />
    );
  }

  if (step === "success") {
    return (
      <View style={styles.successPage}>
        <View style={styles.successIcon}>
          <CheckCircle size={30} color={colors.success} />
        </View>
        <Text style={styles.title}>Transfer complete</Text>
        <Text style={styles.subtitle}>
          {formatNaira(numericAmount)} moved from {walletLabel(fromType)} to{" "}
          {walletLabel(toType)}.
        </Text>
        {result?.reference ? (
          <Text selectable style={styles.reference}>Reference: {result.reference}</Text>
        ) : null}
        <Button
          title="Done"
          onPress={() => {
            setStep("form");
            setPin("");
            setAmount("");
            setReason("");
          }}
        />
      </View>
    );
  }

  return (
    <ScrollView
      style={styles.page}
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.heading}>
        <Text style={styles.title}>
          {step === "form" ? "Move between wallets" : "Review transfer"}
        </Text>
        <Text style={styles.subtitle}>
          {step === "form"
            ? "Choose where the money is coming from and going to."
            : "Check the details before confirming your transfer."}
        </Text>
      </View>

      {step === "form" ? (
        <View style={styles.card}>
          <View style={styles.field}>
            <Text style={styles.label}>From wallet</Text>
            <SelectSheet
              title="Choose source wallet"
              options={fromOptions}
              value={fromType}
              onSelect={changeSource}
            />
            <Text style={styles.helper}>
              Available: {formatNaira(sourceWallet?.balance ?? 0)}
              {fromType === "emergency" ? " · Emergency unlock rules apply" : ""}
            </Text>
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>To wallet</Text>
            <SelectSheet
              title="Choose destination wallet"
              options={toOptions}
              value={toType}
              onSelect={(value) => {
                setToType(value as WalletType);
                setError("");
              }}
            />
          </View>

          <FormField
            label="Amount"
            value={amount}
            onChangeText={(value) => {
              const cleaned = value.replace(/[^\d.]/g, "");
              const [whole, ...fraction] = cleaned.split(".");
              setAmount(fraction.length ? `${whole}.${fraction.join("").slice(0, 2)}` : whole);
              setError("");
            }}
            placeholder="Minimum ₦1,000"
            keyboardType="decimal-pad"
            left={<Text style={styles.currency}>₦</Text>}
            hint="Minimum transfer amount is ₦1,000."
          />

          <FormField
            label={fromType === "emergency" ? "Reason (required)" : "Reason (optional)"}
            value={reason}
            onChangeText={(value) => {
              setReason(value);
              setError("");
            }}
            placeholder="Why are you moving this money?"
            maxLength={200}
          />

          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <Button title="Review transfer" onPress={continueToReview} />
        </View>
      ) : (
        <View style={styles.card}>
          <View style={styles.reviewCard}>
            <ReviewRow label="From" value={`${walletLabel(fromType)} wallet`} />
            <ReviewRow label="To" value={`${walletLabel(toType)} wallet`} />
            <ReviewRow label="Amount" value={formatNaira(numericAmount)} prominent />
            {reason.trim() ? <ReviewRow label="Reason" value={reason.trim()} /> : null}
          </View>
          <FormField
            label="Transfer PIN"
            value={pin}
            onChangeText={(value) => {
              setPin(value.replace(/\D/g, "").slice(0, 4));
              setError("");
            }}
            placeholder="4-digit PIN"
            keyboardType="number-pad"
            secureTextEntry={!showPin}
            maxLength={4}
            right={
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showPin ? "Hide PIN" : "Show PIN"}
                onPress={() => setShowPin((visible) => !visible)}
                style={styles.eye}
              >
                {showPin ? <EyeOff size={18} color={colors.muted2} /> : <Eye size={18} color={colors.muted2} />}
              </Pressable>
            }
          />
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <Button
            title="Confirm transfer"
            onPress={() => void confirmTransfer()}
            loading={sending}
            disabled={sending || pin.length !== 4}
          />
          <Button
            title="Edit details"
            variant="ghost"
            size="md"
            disabled={sending}
            onPress={() => {
              setError("");
              setStep("form");
            }}
          />
        </View>
      )}
    </ScrollView>
  );
}

function ReviewRow({
  label,
  value,
  prominent = false,
}: {
  label: string;
  value: string;
  prominent?: boolean;
}) {
  return (
    <View style={styles.reviewRow}>
      <Text style={styles.helper}>{label}</Text>
      <Text style={[styles.reviewValue, prominent && styles.amountValue]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.lg },
  heading: { gap: spacing.xs, paddingTop: spacing.sm },
  title: {
    fontFamily: typography.headingFont,
    fontSize: 23,
    color: colors.text,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: typography.fontFamily,
    fontSize: 14,
    color: colors.muted,
    textAlign: "center",
    lineHeight: 20,
  },
  card: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.lg,
  },
  field: { gap: spacing.sm },
  label: { fontFamily: typography.fontFamilySemibold, fontSize: 12, color: colors.textSecondary },
  helper: { fontFamily: typography.fontFamily, fontSize: 12, color: colors.muted },
  currency: { fontFamily: typography.fontFamilyMedium, color: colors.muted, fontSize: 15 },
  errorText: {
    fontFamily: typography.fontFamily,
    color: colors.dangerText,
    backgroundColor: colors.dangerLight,
    borderColor: colors.dangerBorder,
    borderWidth: 1,
    padding: spacing.md,
    borderRadius: radius.md,
    overflow: "hidden",
  },
  reviewCard: {
    backgroundColor: colors.background,
    borderRadius: radius.lg,
    padding: spacing.lg,
    gap: spacing.lg,
  },
  reviewRow: {
    flexDirection: "row",
    alignItems: "flex-start",
    justifyContent: "space-between",
    gap: spacing.md,
  },
  reviewValue: {
    flexShrink: 1,
    textAlign: "right",
    fontFamily: typography.fontFamilySemibold,
    fontSize: 13,
    color: colors.text,
  },
  amountValue: { fontSize: 18, color: colors.primary },
  eye: { padding: spacing.xs },
  loading: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.sm,
  },
  successPage: {
    flex: 1,
    backgroundColor: colors.background,
    padding: spacing.xl,
    justifyContent: "center",
    gap: spacing.lg,
  },
  successIcon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.successLight,
    alignItems: "center",
    justifyContent: "center",
    alignSelf: "center",
  },
  reference: {
    textAlign: "center",
    fontFamily: typography.fontFamily,
    fontSize: 12,
    color: colors.muted,
  },
});
