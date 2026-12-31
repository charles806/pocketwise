import { useRouter } from "expo-router";
import {
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import {
  ArrowBigRight,
  ArrowDownLeft,
  ArrowUpRight,
  ReceiptText,
} from "lucide-react-native";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState, LoadingState } from "@/components/ui/EmptyState";
import { ListItem } from "@/components/ui/ListItem";
import { Section } from "@/components/ui/Section";
import { colors, radius, spacing, typography } from "@/constants/theme";
import { transferOptions } from "@/constants/transferOptions";
import { useTransactions } from "@/hooks/useTransactions";
import type { Transaction } from "@/types";
import { formatDate, formatNaira } from "@/utils/format";

export default function TransferHub() {
  const router = useRouter();
  const { data, isPending, isError, isRefetching, refetch } = useTransactions(
    "all",
    1,
    true,
  );
  const transactions = data?.transactions.slice(0, 5) ?? [];
  const refresh = () => {
    void refetch();
  };

  return (
    <ScrollView
      contentContainerStyle={styles.content}
      refreshControl={
        <RefreshControl refreshing={isRefetching} onRefresh={refresh} />
      }
    >
      <View style={styles.heading}>
        <Text accessibilityRole="header" style={styles.title}>
          Send Money
        </Text>
        <Text style={styles.subtitle}>Transfer funds quickly and securely</Text>
      </View>

      <Card style={styles.optionsCard}>
        {transferOptions.map(({ method, title, subtitle }, index) => (
          <Pressable
            key={method}
            accessibilityRole="button"
            accessibilityLabel={title}
            accessibilityHint={subtitle}
            onPress={() => {
              if (method === "bank") router.push("/wallet/transfer/bank");
              else if (method === "wallet") router.push("/wallet/transfer/wallet");
              else {
                router.push({
                  pathname: "/wallet/transfer/[method]",
                  params: { method },
                });
              }
            }}
            style={({ pressed }) => [
              styles.optionRow,
              index < transferOptions.length - 1 && styles.divider,
              pressed && styles.optionPressed,
            ]}
          >
            <View style={styles.optionText}>
              <Text style={styles.optionTitle}>{title}</Text>
              <Text style={styles.optionSubtitle}>{subtitle}</Text>
            </View>
            <View style={styles.arrowBox}>
              <ArrowBigRight size={20} color={colors.text} />
            </View>
          </Pressable>
        ))}
      </Card>

      <Card style={styles.listCard}>
        <Section
          title="Recent Transactions"
          right={
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="See all transactions"
              hitSlop={8}
              onPress={() => router.navigate("/transactions")}
            >
              <Text style={styles.link}>See all</Text>
            </Pressable>
          }
        >
          {isError && data && (
            <Text style={styles.notice}>
              Couldn’t refresh transactions. Pull down to try again.
            </Text>
          )}
          {isPending ? (
            <LoadingState text="Loading transactions…" />
          ) : isError && !data ? (
            <EmptyState
              title="Couldn’t load transactions"
              subtitle="Check your connection and try again."
              action={<Button title="Try again" size="md" onPress={refresh} />}
            />
          ) : transactions.length > 0 ? (
            transactions.map((transaction) => (
              <TransactionRow key={transaction.id} transaction={transaction} />
            ))
          ) : (
            <EmptyState
              icon={<ReceiptText size={24} color={colors.muted} />}
              title="No transactions yet"
              subtitle="Your activity will appear here when you add money to your wallet."
              action={
                <Button
                  title="View wallet"
                  size="md"
                  onPress={() => router.navigate("/wallet")}
                />
              }
            />
          )}
        </Section>
      </Card>
    </ScrollView>
  );
}

function TransactionRow({ transaction }: { transaction: Transaction }) {
  const { amount, createdAt, direction, reason } = transaction;
  const outgoing = direction === "sent";
  const Icon = outgoing ? ArrowUpRight : ArrowDownLeft;
  const color = outgoing ? colors.danger : colors.success;
  const label =
    direction === "deposit"
      ? "Deposit"
      : outgoing
        ? "Transfer Out"
        : "Transfer In";

  return (
    <ListItem
      title={reason || label}
      subtitle={formatDate(createdAt)}
      icon={
        <View
          style={[
            styles.icon,
            {
              backgroundColor: outgoing
                ? colors.dangerLight
                : colors.successLight,
            },
          ]}
        >
          <Icon size={16} color={color} />
        </View>
      }
      right={
        <Text style={[styles.amount, { color }]}>
          {outgoing ? "-" : "+"}
          {formatNaira(Math.abs(amount))}
        </Text>
      }
    />
  );
}

const styles = StyleSheet.create({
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
  },
  subtitle: {
    fontFamily: typography.fontFamily,
    color: colors.muted,
    textAlign: "center",
  },
  optionsCard: { padding: spacing.lg, gap: 0 },
  optionRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: spacing.md,
    borderRadius: radius.md,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.lg,
  },
  divider: { borderBottomWidth: 1, borderBottomColor: colors.borderLight },
  optionPressed: { backgroundColor: colors.background },
  optionText: { flex: 1, gap: spacing.xs },
  optionTitle: { fontFamily: typography.headingFontBold, fontSize: 16, color: colors.text },
  optionSubtitle: { fontFamily: typography.fontFamily, fontSize: typography.sizes.small, color: colors.muted },
  arrowBox: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
    borderRadius: radius.md,
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  listCard: { paddingHorizontal: 0, gap: 0 },
  notice: {
    paddingHorizontal: spacing.xl,
    paddingTop: spacing.md,
    fontFamily: typography.fontFamily,
    color: colors.muted,
  },
  link: { fontFamily: typography.fontFamilySemibold, color: colors.primary },
  icon: {
    width: 36,
    height: 36,
    borderRadius: 18,
    alignItems: "center",
    justifyContent: "center",
  },
  amount: {
    fontFamily: typography.fontFamilyBold,
    fontSize: typography.sizes.base,
  },
});
