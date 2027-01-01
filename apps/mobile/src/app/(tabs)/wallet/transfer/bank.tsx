import { useEffect, useMemo, useRef, useState } from "react";
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import { CheckCircle, Eye, EyeOff } from "lucide-react-native";
import { AmountMagnitudeHint } from "@/components/ui/AmountMagnitudeHint";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Button } from "@/components/ui/Button";
import { FormField } from "@/components/ui/FormField";
import { SelectSheet } from "@/components/ui/SelectSheet";
import { TransferReasonPicker } from "@/components/ui/TransferReasonPicker";
import { useAuth } from "@/context/AuthContext";
import { ApiError, transfersApi } from "@/services/api";
import type { Bank, TransferResult } from "@/types";
import { getAmountMagnitude } from "@/utils/amountMagnitude";
import { formatNaira } from "@/utils/format";
import { colors, radius, spacing, typography } from "@/constants/theme";

export default function BankTransferScreen() {
  const router = useRouter();
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [banks, setBanks] = useState<Bank[]>([]);
  const [banksLoading, setBanksLoading] = useState(true);
  const [banksError, setBanksError] = useState("");
  const [bankCode, setBankCode] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [accountName, setAccountName] = useState("");
  const [amount, setAmount] = useState("");
  const [reasonId, setReasonId] = useState("");
  const [note, setNote] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [pinSheetVisible, setPinSheetVisible] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<TransferResult | null>(null);
  const verificationRequest = useRef(0);

  useEffect(() => {
    let active = true;
    transfersApi
      .getBanks()
      .then((items) => {
        if (active) setBanks(items);
      })
      .catch((err: unknown) => {
        if (active) {
          setBanksError(
            err instanceof ApiError ? err.message : "Couldn't load banks.",
          );
        }
      })
      .finally(() => {
        if (active) setBanksLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const bankOptions = useMemo(
    () =>
      [...banks]
        .sort((a, b) => a.bankName.localeCompare(b.bankName))
        .map((bank) => ({ label: bank.bankName, value: bank.bankCode })),
    [banks],
  );
  const selectedBank = banks.find((bank) => bank.bankCode === bankCode);
  const numericAmount = Number(amount.replace(/,/g, "")) || 0;
  const amountMagnitude = getAmountMagnitude(numericAmount);

  const handleAmountChange = (text: string) => {
    const cleaned = text.replace(/[^\d.]/g, "");
    const [whole, ...fraction] = cleaned.split(".");
    const digits = (whole ?? "").replace(/^0+(?=\d)/, "");
    const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    setAmount(
      fraction.length > 0
        ? `${grouped}.${fraction.join("").slice(0, 2)}`
        : grouped,
    );
    setError("");
  };

  const openPinSheet = () => {
    if (!accountName) {
      setError("Verify the account before continuing.");
      return;
    }
    if (!(numericAmount > 0)) {
      setError("Enter an amount greater than ₦0.");
      return;
    }
    if (!reasonId) {
      setError("Choose a reason for this transfer.");
      return;
    }
    setError("");
    setPinSheetVisible(true);
  };

  const updateAccountNumber = (value: string) => {
    verificationRequest.current += 1;
    setAccountNumber(value.replace(/\D/g, "").slice(0, 10));
    setAccountName("");
    setAmount("");
    setReasonId("");
    setNote("");
    setPin("");
    setError("");
  };

  const verifyAccount = async () => {
    if (!bankCode) {
      setError("Select a bank first.");
      return;
    }
    if (!/^\d{10}$/.test(accountNumber)) {
      setError("Enter a valid 10-digit account number.");
      return;
    }

    setVerifying(true);
    setError("");
    const requestId = ++verificationRequest.current;
    try {
      const verified = await transfersApi.verifyAccount(accountNumber, bankCode);
      if (requestId === verificationRequest.current) {
        setAccountName(verified.accountName);
      }
    } catch (err) {
      if (requestId === verificationRequest.current) {
        setError(err instanceof ApiError ? err.message : "Couldn't verify this account.");
      }
    } finally {
      setVerifying(false);
    }
  };

  const submitTransfer = async () => {
    if (!selectedBank || !accountName || !reasonId || numericAmount <= 0 || pin.length !== 4) {
      setError("Complete all fields, verify the account, and enter your 4-digit PIN.");
      return;
    }

    setSending(true);
    setError("");
    try {
      const transfer = await transfersApi.sendToBank({
        bankCode,
        accountNumber,
        accountName,
        amount: numericAmount,
        reasonId,
        note: note.trim() || undefined,
        pin,
      });
      setPinSheetVisible(false);
      setResult(transfer);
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

  if (result) {
    return (
      <View style={styles.successPage}>
        <View style={styles.successIcon}>
          <CheckCircle size={30} color={colors.success} />
        </View>
        <Text style={styles.title}>Transfer submitted</Text>
        <Text style={styles.subtitle}>
          {formatNaira(result.amount)} to {result.accountName ?? accountName} at{" "}
          {result.bankName ?? selectedBank?.bankName}
        </Text>
        <View style={styles.summary}>
          <SummaryRow label="Account number" value={result.accountNumber ?? accountNumber} />
          {result.fee !== undefined && (
            <SummaryRow label="Transfer fee" value={formatNaira(result.fee)} />
          )}
          {result.totalDeduction !== undefined && (
            <SummaryRow label="Total debit" value={formatNaira(result.totalDeduction)} />
          )}
          <SummaryRow label="Reference" value={result.reference} />
        </View>
        <Button title="Done" onPress={() => router.replace("/wallet")} />
      </View>
    );
  }

  return (
    <View style={styles.root}>
      <ScrollView
        style={styles.page}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      >
      <View style={styles.heading}>
        <Text style={styles.title}>Bank transfer</Text>
        <Text style={styles.subtitle}>
          Send money to a Nigerian bank account.
        </Text>
      </View>

      <View style={styles.card}>
        {banksLoading ? (
          <View style={styles.loading}>
            <ActivityIndicator color={colors.primary} />
            <Text style={styles.helper}>Loading banks…</Text>
          </View>
        ) : banksError ? (
          <View style={styles.stack}>
            <Text style={styles.errorText}>{banksError}</Text>
            <Button
              title="Try again"
              size="md"
              variant="secondary"
              onPress={() => {
                setBanksError("");
                setBanksLoading(true);
                transfersApi
                  .getBanks()
                  .then(setBanks)
                  .catch((err: unknown) =>
                    setBanksError(err instanceof ApiError ? err.message : "Couldn't load banks."),
                  )
                  .finally(() => setBanksLoading(false));
              }}
            />
          </View>
        ) : (
          <View style={styles.stack}>
            <View style={styles.field}>
              <Text style={styles.label}>Bank</Text>
              <SelectSheet
                title="Choose a bank"
                options={bankOptions}
                value={bankCode}
                placeholder="Select recipient's bank"
                searchable
                searchPlaceholder="Search banks"
                onSelect={(value) => {
                  verificationRequest.current += 1;
                  setBankCode(value);
                  setAccountName("");
                  setAmount("");
                  setReasonId("");
                  setNote("");
                  setPin("");
                  setError("");
                }}
              />
            </View>
            <FormField
              label="Account number"
              value={accountNumber}
              onChangeText={updateAccountNumber}
              placeholder="10-digit account number"
              keyboardType="number-pad"
              maxLength={10}
            />
            {accountName ? (
              <View style={styles.verified}>
                <CheckCircle size={18} color={colors.success} />
                <View style={styles.verifiedText}>
                  <Text style={styles.verifiedName}>{accountName}</Text>
                  <Text style={styles.helper}>
                    {selectedBank?.bankName} · {accountNumber}
                  </Text>
                </View>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => {
                    verificationRequest.current += 1;
                    setAccountName("");
                    setAmount("");
                    setReasonId("");
                    setNote("");
                    setPin("");
                    setError("");
                  }}
                  hitSlop={8}
                >
                  <Text style={styles.changeText}>Change</Text>
                </Pressable>
              </View>
            ) : (
              <Button
                title="Verify account"
                size="md"
                variant="secondary"
                loading={verifying}
                disabled={!bankCode || accountNumber.length !== 10 || verifying}
                onPress={() => void verifyAccount()}
              />
            )}

            {error ? <Text style={styles.errorText}>{error}</Text> : null}
            {accountName ? (
              <>
                <View style={styles.amountFieldWrap}>
                  <FormField
                    label="Amount"
                    labelAccessory={
                      amountMagnitude ? (
                        <AmountMagnitudeHint magnitude={amountMagnitude} />
                      ) : null
                    }
                    value={amount}
                    onChangeText={handleAmountChange}
                    placeholder="0.00"
                    keyboardType="decimal-pad"
                    left={<Text style={styles.currency}>₦</Text>}
                  />
                </View>

                <View style={styles.field}>
                  <Text style={styles.label}>Reason for transfer</Text>
                  <TransferReasonPicker
                    value={reasonId}
                    onSelect={(value) => {
                      setReasonId(value);
                      setError("");
                    }}
                  />
                </View>

                <FormField
                  label="Remark (optional)"
                  value={note}
                  onChangeText={setNote}
                  placeholder="Add a remark"
                  multiline
                  maxLength={200}
                />
                <Button
                  title={numericAmount > 0 ? "Continue" : "Enter amount"}
                  onPress={openPinSheet}
                  disabled={!accountName || numericAmount <= 0 || !reasonId}
                />
              </>
            ) : null}
          </View>
        )}
      </View>
      </ScrollView>
      <BottomSheet
        visible={pinSheetVisible}
        onClose={() => setPinSheetVisible(false)}
      >
        <View style={styles.pinSheet}>
          <Text style={styles.pinSheetTitle}>Confirm transfer</Text>
          <Text style={styles.pinSheetSubtitle}>
            {formatNaira(numericAmount)} to {accountName} at {selectedBank?.bankName}
          </Text>
          <View style={styles.pinField}>
            <Text style={styles.label}>Transfer PIN</Text>
            <View style={styles.pinWrap}>
              <TextInput
                value={pin}
                onChangeText={(value) => {
                  setPin(value.replace(/\D/g, "").slice(0, 4));
                  setError("");
                }}
                placeholder="••••"
                placeholderTextColor={colors.muted2}
                keyboardType="number-pad"
                secureTextEntry={!showPin}
                maxLength={4}
                style={styles.pinInput}
                autoFocus
              />
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={showPin ? "Hide PIN" : "Show PIN"}
                onPress={() => setShowPin((visible) => !visible)}
                style={styles.eye}
              >
                {showPin ? (
                  <EyeOff size={18} color={colors.muted2} />
                ) : (
                  <Eye size={18} color={colors.muted2} />
                )}
              </Pressable>
            </View>
          </View>
          {error ? <Text style={styles.errorText}>{error}</Text> : null}
          <Button
            title="Confirm and send"
            onPress={() => void submitTransfer()}
            loading={sending}
            disabled={pin.length !== 4 || sending}
          />
        </View>
      </BottomSheet>
    </View>
  );
}

function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.summaryRow}>
      <Text style={styles.helper}>{label}</Text>
      <Text selectable style={styles.summaryValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  page: { flex: 1, backgroundColor: colors.background },
  content: { padding: spacing.lg, paddingBottom: spacing.xxxl, gap: spacing.lg },
  heading: { gap: spacing.xs, paddingTop: spacing.sm },
  title: { fontFamily: typography.headingFont, fontSize: 23, color: colors.text },
  subtitle: { fontFamily: typography.fontFamily, fontSize: 14, color: colors.muted },
  card: {
    backgroundColor: colors.surface,
    padding: spacing.lg,
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.borderLight,
    gap: spacing.lg,
  },
  stack: { gap: spacing.lg },
  field: { gap: spacing.sm },
  amountFieldWrap: { gap: spacing.sm },
  label: { fontFamily: typography.fontFamilySemibold, fontSize: 12, color: colors.textSecondary },
  loading: { minHeight: 140, alignItems: "center", justifyContent: "center", gap: spacing.sm },
  helper: { fontFamily: typography.fontFamily, fontSize: 12, color: colors.muted },
  verified: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
    backgroundColor: colors.successLight,
    borderColor: colors.successBorder,
    borderWidth: 1,
    borderRadius: radius.lg,
    padding: spacing.md,
  },
  verifiedText: { flex: 1, gap: 2 },
  verifiedName: { fontFamily: typography.fontFamilySemibold, color: colors.text, fontSize: 14 },
  changeText: { fontFamily: typography.fontFamilySemibold, color: colors.primary, fontSize: 12 },
  currency: { fontFamily: typography.fontFamilyMedium, color: colors.muted, fontSize: 15 },
  eye: { padding: spacing.xs },
  pinSheet: { gap: spacing.lg, paddingBottom: spacing.sm },
  pinSheetTitle: {
    fontFamily: typography.headingFontBold,
    fontSize: 19,
    color: colors.text,
    textAlign: "center",
  },
  pinSheetSubtitle: {
    fontFamily: typography.fontFamily,
    fontSize: 13,
    color: colors.muted,
    textAlign: "center",
  },
  pinField: { gap: spacing.sm },
  pinWrap: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: colors.inputBg,
    borderWidth: 1.5,
    borderColor: colors.border,
    borderRadius: radius.lg,
    paddingHorizontal: spacing.lg,
  },
  pinInput: {
    flex: 1,
    paddingVertical: 14,
    fontFamily: typography.fontFamily,
    fontSize: 20,
    color: colors.text,
    textAlign: "center",
    letterSpacing: 8,
  },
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
  summary: {
    backgroundColor: colors.surface,
    borderRadius: radius.panel,
    borderWidth: 1,
    borderColor: colors.borderLight,
    padding: spacing.lg,
    gap: spacing.md,
  },
  summaryRow: { flexDirection: "row", justifyContent: "space-between", gap: spacing.md },
  summaryValue: {
    flexShrink: 1,
    textAlign: "right",
    fontFamily: typography.fontFamilySemibold,
    fontSize: 12,
    color: colors.text,
  },
});
