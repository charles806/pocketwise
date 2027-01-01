import { useEffect, useState } from "react";
import { Redirect, useLocalSearchParams, useRouter } from "expo-router";
import { useQueryClient } from "@tanstack/react-query";
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
  type KeyboardTypeOptions,
} from "react-native";
import * as Clipboard from "expo-clipboard";
import { Check, CheckCircle, Copy, Eye, EyeOff } from "lucide-react-native";
import { getReasonLabel } from "@repo/ui/transfer-reasons";
import { Avatar } from "@/components/ui/Avatar";
import { AmountMagnitudeHint } from "@/components/ui/AmountMagnitudeHint";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { FormField } from "@/components/ui/FormField";
import { ListItem } from "@/components/ui/ListItem";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { TransferReasonPicker } from "@/components/ui/TransferReasonPicker";
import { Section } from "@/components/ui/Section";
import { colors, radius, spacing, typography } from "@/constants/theme";
import { transferOptions } from "@/constants/transferOptions";
import { ApiError, authApi, transfersApi, walletApi } from "@/services/api";
import { useAuth } from "@/context/AuthContext";
import { getAmountMagnitude } from "@/utils/amountMagnitude";
import { formatNaira } from "@/utils/format";

type Step = "lookup" | "transfer" | "success";
type LookupType = "account" | "phone" | "username";
type Recipient = {
  id: string;
  firstName: string;
  lastName: string;
  userName: string;
};

const LOOKUP_TABS: {
  type: LookupType;
  label: string;
  placeholder: string;
  keyboardType: KeyboardTypeOptions;
}[] = [
  {
    type: "account",
    label: "Account Number",
    placeholder: "Enter account number",
    keyboardType: "number-pad",
  },
  {
    type: "phone",
    label: "Phone Number",
    placeholder: "Enter phone number",
    keyboardType: "phone-pad",
  },
  {
    type: "username",
    label: "Username",
    placeholder: "Enter username",
    keyboardType: "default",
  },
];

export default function TransferDestination() {
  const { method } = useLocalSearchParams<{ method: string }>();
  const router = useRouter();
  const queryClient = useQueryClient();
  const { user } = useAuth();
  const option = transferOptions.find((entry) => entry.method === method);
  const isP2p = option?.method === "p2p";

  const [step, setStep] = useState<Step>("lookup");
  const [activeTab, setActiveTab] = useState<LookupType>("account");
  const [query, setQuery] = useState("");
  const [recentRecipients, setRecentRecipients] = useState<Recipient[]>([]);
  const [recipient, setRecipient] = useState<Recipient | null>(null);
  const [amount, setAmount] = useState("");
  const [reasonId, setReasonId] = useState("");
  const [note, setNote] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [pinSheetVisible, setPinSheetVisible] = useState(false);
  const [reference, setReference] = useState("");
  const [copied, setCopied] = useState(false);
  const [lookingUp, setLookingUp] = useState(false);
  const [sending, setSending] = useState(false);
  const [lookupError, setLookupError] = useState("");
  const [formError, setFormError] = useState("");

  useEffect(() => {
    if (!isP2p) return;
    let active = true;
    walletApi
      .getRecentP2pRecipients()
      .then((rows) => {
        if (!active) return;
        setRecentRecipients(
          rows.map((row) => ({
            id: row.recipientUserId,
            firstName: row.recipientFirstName,
            lastName: row.recipientLastName,
            userName: row.recipientUserName,
          })),
        );
      })
      .catch(() => {
        // Recent recipients are a shortcut only; lookup still works without them.
      });
    return () => {
      active = false;
    };
  }, [isP2p]);

  if (!option) return <Redirect href="/wallet/transfer" />;
  if (!isP2p) {
    return (
      <EmptyState
        title={option.title}
        subtitle="This transfer option is not available yet."
      />
    );
  }

  const activeTabConfig =
    LOOKUP_TABS.find((tab) => tab.type === activeTab) ?? LOOKUP_TABS[0];
  const numericAmount = Number(amount.replace(/,/g, "")) || 0;
  const amountMagnitude = getAmountMagnitude(numericAmount);

  const openPinSheet = () => {
    if (!(numericAmount > 0)) {
      setFormError("Enter an amount greater than ₦0.");
      return;
    }
    if (!reasonId) {
      setFormError("Choose a reason for this transfer.");
      return;
    }
    setFormError("");
    setPinSheetVisible(true);
  };

  const selectRecipient = (next: Recipient) => {
    setRecipient(next);
    setLookupError("");
    setStep("transfer");
  };

  const handleLookup = async () => {
    const value = query.trim();
    if (!value) {
      setLookupError(`Enter your ${activeTabConfig.label.toLowerCase()}`);
      return;
    }
    setLookingUp(true);
    setLookupError("");
    try {
      const found = await authApi.lookup(activeTab, value);
      selectRecipient(found);
    } catch (err) {
      setLookupError(
        err instanceof ApiError
          ? err.message
          : "Couldn't find that user. Check the details and try again.",
      );
    } finally {
      setLookingUp(false);
    }
  };

  const handleAmountChange = (text: string) => {
    const cleaned = text.replace(/[^\d.]/g, "");
    const [whole, ...fraction] = cleaned.split(".");
    const digits = (whole ?? "").replace(/^0+(?=\d)/, "");
    const grouped = digits.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    setAmount(fraction.length > 0 ? `${grouped}.${fraction.join("").slice(0, 2)}` : grouped);
    setFormError("");
  };

  const handleSend = async () => {
    if (!recipient) return;
    if (!/^\d{4}$/.test(pin)) {
      setFormError("Enter your 4-digit transfer PIN.");
      return;
    }

    setSending(true);
    setFormError("");
    try {
      const result = await transfersApi.sendP2p({
        receiverUserId: recipient.id,
        amount: numericAmount,
        reasonId,
        note: note.trim() || undefined,
        pin,
      });
      setReference(result.reference);
      setPinSheetVisible(false);
      setStep("success");
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["wallet"] }),
        queryClient.invalidateQueries({ queryKey: ["transactions", user?.id] }),
        queryClient.invalidateQueries({ queryKey: ["spending-overview", user?.id] }),
      ]);
    } catch (err) {
      setFormError(
        err instanceof ApiError
          ? err.message
          : "Transfer failed. Please try again.",
      );
    } finally {
      setSending(false);
    }
  };

  const reset = () => {
    setStep("lookup");
    setActiveTab("account");
    setQuery("");
    setRecipient(null);
    setAmount("");
    setReasonId("");
    setNote("");
    setPin("");
    setShowPin(false);
    setPinSheetVisible(false);
    setReference("");
    setCopied(false);
    setLookupError("");
    setFormError("");
  };

  const handleCopy = async () => {
    await Clipboard.setStringAsync(reference);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <View style={styles.page}>
    <ScrollView
      contentContainerStyle={styles.content}
      keyboardShouldPersistTaps="handled"
    >
      {step === "lookup" && (
        <>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.title}>
              Send to Pocketwise User
            </Text>
            <Text style={styles.subtitle}>
              Search by account number, phone number or username
            </Text>
          </View>

          {recentRecipients.length > 0 && (
            <Card style={styles.listCard}>
              <Section title="Recent Recipients">
                {recentRecipients.map((entry) => (
                  <ListItem
                    key={entry.id}
                    icon={
                      <Avatar
                        firstName={entry.firstName}
                        lastName={entry.lastName}
                        size={36}
                      />
                    }
                    title={`${entry.firstName} ${entry.lastName}`}
                    subtitle={`@${entry.userName}`}
                    showChevron
                    onPress={() => selectRecipient(entry)}
                  />
                ))}
              </Section>
            </Card>
          )}

          <Card style={styles.formCard}>
            <View style={styles.tabRow}>
              {LOOKUP_TABS.map((tab) => {
                const active = tab.type === activeTab;
                return (
                  <Pressable
                    key={tab.type}
                    accessibilityRole="button"
                    accessibilityState={{ selected: active }}
                    accessibilityLabel={tab.label}
                    onPress={() => {
                      setActiveTab(tab.type);
                      setQuery("");
                      setLookupError("");
                    }}
                    style={[styles.tab, active && styles.tabActive]}
                  >
                    <Text
                      style={[styles.tabText, active && styles.tabTextActive]}
                    >
                      {tab.label}
                    </Text>
                  </Pressable>
                );
              })}
            </View>

            <FormField
              value={query}
              onChangeText={(text) => {
                setQuery(text);
                setLookupError("");
              }}
              placeholder={activeTabConfig.placeholder}
              keyboardType={activeTabConfig.keyboardType}
              autoCapitalize="none"
              autoCorrect={false}
            />

            {lookupError ? <ErrorBanner message={lookupError} /> : null}

            <Button
              title="Continue"
              loading={lookingUp}
              disabled={!query.trim() || lookingUp}
              onPress={() => {
                void handleLookup();
              }}
            />
          </Card>
        </>
      )}

      {step === "transfer" && recipient && (
        <>
          <View style={styles.heading}>
            <Text accessibilityRole="header" style={styles.title}>
              Send Money
            </Text>
            <Text style={styles.subtitle}>
              Confirm the recipient and enter the transfer details
            </Text>
          </View>

          <Card style={styles.recipientCard}>
            <Avatar
              firstName={recipient.firstName}
              lastName={recipient.lastName}
              size={44}
            />
            <View style={styles.recipientText}>
              <Text style={styles.recipientName}>
                {recipient.firstName} {recipient.lastName}
              </Text>
              <Text style={styles.recipientHandle}>@{recipient.userName}</Text>
            </View>
          </Card>

          <Card style={styles.formCard}>
            <View style={styles.amountFieldWrap}>
              <FormField
                label="Amount"
                labelAccessory={
                  amountMagnitude ? (
                    <AmountMagnitudeHint magnitude={amountMagnitude} />
                  ) : null
                }
                left={<Text style={styles.currency}>₦</Text>}
                value={amount}
                onChangeText={handleAmountChange}
                placeholder="0.00"
                keyboardType="decimal-pad"
              />
            </View>

            <TransferReasonPicker
              value={reasonId}
              onSelect={(id) => {
                setReasonId(id);
                setFormError("");
              }}
            />

            <FormField
              label="Remark (optional)"
              value={note}
              onChangeText={setNote}
              placeholder="Add a remark"
              multiline
              maxLength={200}
            />
            {formError ? <ErrorBanner message={formError} /> : null}

            <View style={styles.actions}>
              <Button
                title="Back"
                variant="secondary"
                onPress={() => {
                  setFormError("");
                  setStep("lookup");
                }}
                style={styles.flex}
              />
              <Button
                title={
                  numericAmount > 0
                    ? "Continue"
                    : "Enter amount"
                }
                onPress={() => {
                  openPinSheet();
                }}
                style={styles.flex}
              />
            </View>
          </Card>
        </>
      )}

      {step === "success" && recipient && (
        <Card style={styles.successCard}>
          <View style={styles.successIcon}>
            <CheckCircle size={28} color={colors.success} />
          </View>
          <Text accessibilityRole="header" style={styles.successTitle}>
            Transfer Successful
          </Text>
          <Text style={styles.successSubtitle}>
            {formatNaira(numericAmount)} sent to {recipient.firstName}{" "}
            {recipient.lastName}
          </Text>

          <View style={styles.details}>
            <DetailRow label="Amount" value={formatNaira(numericAmount)} />
            <DetailRow
              label="Recipient"
              value={`${recipient.firstName} ${recipient.lastName} (@${recipient.userName})`}
            />
            <View style={styles.detailRow}>
              <Text style={styles.detailLabel}>Reference</Text>
              <View style={styles.referenceRow}>
                <Text selectable style={styles.detailValue}>
                  {reference}
                </Text>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Copy reference"
                  hitSlop={8}
                  onPress={handleCopy}
                >
                  {copied ? (
                    <Check size={14} color={colors.success} />
                  ) : (
                    <Copy size={14} color={colors.muted2} />
                  )}
                </Pressable>
              </View>
            </View>
            <DetailRow
              label="Reason"
              value={getReasonLabel(reasonId) ?? reasonId}
            />
            {note.trim() ? (
              <DetailRow label="Remark" value={note.trim()} />
            ) : null}
          </View>

          <View style={styles.actions}>
            <Button
              title="Send Another"
              variant="secondary"
              onPress={reset}
              style={styles.flex}
            />
            <Button
              title="Go to Wallet"
              onPress={() => {
                reset();
                router.navigate("/wallet");
              }}
              style={styles.flex}
            />
          </View>
        </Card>
      )}
    </ScrollView>
    <BottomSheet
      visible={pinSheetVisible}
      onClose={() => {
        setPinSheetVisible(false);
        setFormError("");
      }}
    >
      <View style={styles.pinSheet}>
        <Text style={styles.pinSheetTitle}>Confirm transfer</Text>
        <Text style={styles.pinSheetSubtitle}>
          {formatNaira(numericAmount)} to {recipient?.firstName} {recipient?.lastName}
        </Text>
        <View style={styles.pinField}>
          <Text style={styles.pinLabel}>Transfer PIN</Text>
          <View style={styles.pinWrap}>
            <TextInput
              value={pin}
              onChangeText={(text) => {
                setPin(text.replace(/\D/g, "").slice(0, 4));
                setFormError("");
              }}
              secureTextEntry={!showPin}
              keyboardType="number-pad"
              maxLength={4}
              placeholder="••••"
              placeholderTextColor={colors.muted2}
              style={styles.pinInput}
              autoFocus
            />
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={showPin ? "Hide PIN" : "Show PIN"}
              hitSlop={8}
              onPress={() => setShowPin((value) => !value)}
              style={styles.eyeButton}
            >
              {showPin ? (
                <EyeOff size={20} color={colors.muted2} />
              ) : (
                <Eye size={20} color={colors.muted2} />
              )}
            </Pressable>
          </View>
        </View>
        {formError ? <ErrorBanner message={formError} /> : null}
        <Button
          title="Confirm and send"
          loading={sending}
          disabled={pin.length !== 4 || sending}
          onPress={() => void handleSend()}
        />
      </View>
    </BottomSheet>
    <Modal visible={sending} transparent animationType="fade" statusBarTranslucent>
      <View style={styles.loadingOverlay}>
        <ActivityIndicator size="large" color={colors.primary} />
        <Text style={styles.loadingText}>Sending your transfer…</Text>
      </View>
    </Modal>
    </View>
  );
}

function ErrorBanner({ message }: { message: string }) {
  return (
    <View style={styles.errorBanner}>
      <Text style={styles.errorText}>{message}</Text>
    </View>
  );
}

function DetailRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.detailRow}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: colors.background },
  content: {
    alignSelf: "center",
    width: "100%",
    maxWidth: 944,
    paddingHorizontal: spacing.lg,
    paddingBottom: 40,
    gap: spacing.lg,
  },
  heading: {
    alignItems: "center",
    paddingVertical: spacing.md,
    gap: spacing.xs,
  },
  title: {
    fontFamily: typography.headingFont,
    fontSize: typography.sizes.heading,
    color: colors.text,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: typography.fontFamily,
    color: colors.muted,
    textAlign: "center",
  },
  listCard: { paddingHorizontal: 0, gap: 0 },
  formCard: { padding: spacing.lg, gap: spacing.lg },
  amountFieldWrap: { gap: spacing.sm },
  tabRow: {
    flexDirection: "row",
    gap: spacing.xs,
    backgroundColor: colors.inputBg,
    borderRadius: radius.md,
    padding: spacing.xs,
  },
  tab: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.xs,
    borderRadius: radius.sm,
  },
  tabActive: { backgroundColor: colors.primary },
  tabText: {
    fontFamily: typography.fontFamilyMedium,
    fontSize: typography.sizes.small,
    color: colors.muted,
    textAlign: "center",
  },
  tabTextActive: {
    fontFamily: typography.fontFamilySemibold,
    color: colors.surface,
  },
  recipientCard: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
  },
  recipientText: { flex: 1, gap: 2 },
  recipientName: {
    fontFamily: typography.headingFontBold,
    fontSize: 16,
    color: colors.text,
  },
  recipientHandle: {
    fontFamily: typography.fontFamily,
    fontSize: typography.sizes.small,
    color: colors.muted,
  },
  currency: {
    fontFamily: typography.fontFamilyMedium,
    fontSize: 15,
    color: colors.muted,
    marginRight: spacing.xs,
  },
  pinField: { gap: 6 },
  pinSheet: { gap: spacing.lg, paddingBottom: spacing.sm },
  pinSheetTitle: {
    fontFamily: typography.headingFontBold,
    fontSize: 19,
    color: colors.text,
    textAlign: "center",
  },
  pinSheetSubtitle: {
    fontFamily: typography.fontFamily,
    color: colors.muted,
    textAlign: "center",
    fontSize: 13,
  },
  pinLabel: {
    fontSize: 12,
    fontWeight: "600",
    color: "#334155",
    fontFamily: typography.fontFamilySemibold,
  },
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
    fontSize: 20,
    color: colors.text,
    textAlign: "center",
    letterSpacing: 8,
    fontWeight: "700",
  },
  eyeButton: { padding: spacing.xs },
  actions: {
    flexDirection: "row",
    gap: spacing.md,
  },
  flex: { flex: 1 },
  errorBanner: {
    backgroundColor: colors.dangerLight,
    borderWidth: 1,
    borderColor: colors.dangerBorder,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  errorText: {
    fontFamily: typography.fontFamily,
    fontSize: 13,
    color: colors.dangerText,
  },
  successCard: {
    alignItems: "center",
    padding: spacing.xxl,
    gap: spacing.md,
  },
  successIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: colors.successLight,
    alignItems: "center",
    justifyContent: "center",
  },
  successTitle: {
    fontFamily: typography.headingFontBold,
    fontSize: 18,
    color: colors.text,
    textAlign: "center",
  },
  successSubtitle: {
    fontFamily: typography.fontFamily,
    fontSize: 13,
    color: colors.muted,
    textAlign: "center",
    lineHeight: 19,
  },
  details: {
    width: "100%",
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  detailRow: { gap: spacing.xs },
  detailLabel: {
    fontFamily: typography.fontFamily,
    fontSize: 11,
    color: colors.muted2,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  detailValue: {
    flexShrink: 1,
    fontFamily: typography.fontFamilyMedium,
    fontSize: 13,
    color: colors.textSecondary,
  },
  referenceRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.sm,
  },
  loadingOverlay: {
    flex: 1,
    backgroundColor: "rgba(255,255,255,0.92)",
    alignItems: "center",
    justifyContent: "center",
    gap: spacing.md,
  },
  loadingText: {
    fontFamily: typography.fontFamilySemibold,
    color: colors.textSecondary,
    fontSize: 14,
  },
});
