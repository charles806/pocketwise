import { useMemo } from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { getReasonById, TRANSFER_REASONS } from "@repo/ui/transfer-reasons";
import { useAuth } from "@/context/AuthContext";
import { transactionsApi } from "@/services/api";
import { formatNaira } from "@/utils/format";
import type { Transaction } from "@/types";
import { colors, radius, spacing, typography } from "@/constants/theme";

const CATEGORY_COLORS = ["#4f46e5", "#10b981", "#f59e0b", "#f43f5e"];

async function getMonthToDateSpending(
  year: number,
  month: number,
  signal: AbortSignal,
) {
  const monthStart = new Date(year, month, 1);
  const totals = new Map<string, number>();
  let total = 0;
  let page = 1;
  let hasMore = true;

  while (hasMore) {
    const response = await transactionsApi.list(page, "all", signal);
    let reachedPreviousMonth = false;

    for (const transaction of response.transactions) {
      const createdAt = new Date(transaction.createdAt);
      if (!Number.isFinite(createdAt.getTime())) continue;
      if (createdAt < monthStart) {
        reachedPreviousMonth = true;
        break;
      }

      if (
        transaction.direction !== "sent" ||
        transaction.status !== "success" ||
        !["transfer", "withdrawal", "fee"].includes(transaction.type)
      ) {
        continue;
      }

      const amount = Math.abs(Number(transaction.amount));
      if (!Number.isFinite(amount) || amount === 0) continue;

      const reason = findReason(transaction);
      const category = reason?.category ?? "Other";
      totals.set(category, (totals.get(category) ?? 0) + amount);
      total += amount;
    }

    if (reachedPreviousMonth || !response.hasMore || response.transactions.length === 0) {
      hasMore = false;
    } else {
      page += 1;
    }
  }

  const categories = [...totals.entries()]
    .map(([label, amount]) => ({ label, amount }))
    .sort((a, b) => b.amount - a.amount);

  return { total, categories };
}

function findReason(transaction: Transaction) {
  if (transaction.reasonId) {
    const byId = getReasonById(transaction.reasonId);
    if (byId) return byId;
  }

  const reason = transaction.reason?.trim().toLowerCase();
  return TRANSFER_REASONS.find(
    (item) => item.id === reason || item.label.toLowerCase() === reason,
  );
}

export function SpendingOverview() {
  const { accessToken, user } = useAuth();
  const now = new Date();
  const year = now.getFullYear();
  const month = now.getMonth();
  const monthKey = `${year}-${String(month + 1).padStart(2, "0")}`;
  const monthLabel = now.toLocaleDateString("en-NG", { month: "long" });

  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ["spending-overview", user?.id, monthKey],
    queryFn: ({ signal }) => getMonthToDateSpending(year, month, signal),
    enabled: Boolean(accessToken && user?.id),
    retry: false,
    staleTime: 60_000,
  });

  const categories = useMemo(() => {
    const values = data?.categories ?? [];
    if (values.length <= 4) return values;

    const visible = values.slice(0, 3);
    const otherAmount = values.slice(3).reduce((sum, item) => sum + item.amount, 0);
    return [...visible, { label: "Other", amount: otherAmount }];
  }, [data?.categories]);

  const maxAmount = categories[0]?.amount ?? 0;

  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title}>Spending Overview</Text>
        <Text style={styles.period}>{monthLabel} to date</Text>
      </View>

      {isLoading ? (
        <Text style={styles.message}>Loading this month’s spending…</Text>
      ) : isError ? (
        <View style={styles.messageWrap}>
          <Text style={styles.message}>Couldn’t load your spending data.</Text>
          <Pressable
            accessibilityRole="button"
            onPress={() => void refetch()}
            hitSlop={8}
          >
            <Text style={styles.retry}>Try again</Text>
          </Pressable>
        </View>
      ) : (
        <>
          <View style={styles.totalRow}>
            <Text style={styles.totalLabel}>Total spent</Text>
            <Text style={styles.total}>{formatNaira(data?.total ?? 0)}</Text>
          </View>
          {categories.length === 0 ? (
            <Text style={styles.message}>No completed spending this month yet.</Text>
          ) : (
            <View style={styles.items}>
              {categories.map((item, index) => (
                <SpendingItem
                  key={item.label}
                  label={item.label}
                  amount={item.amount}
                  progress={maxAmount > 0 ? (item.amount / maxAmount) * 100 : 0}
                  color={CATEGORY_COLORS[index % CATEGORY_COLORS.length]}
                />
              ))}
            </View>
          )}
        </>
      )}
    </View>
  );
}

function SpendingItem({
  label,
  amount,
  progress,
  color,
}: {
  label: string;
  amount: number;
  progress: number;
  color: string;
}) {
  return (
    <View style={styles.item}>
      <View style={styles.itemHeader}>
        <Text style={styles.itemLabel}>{label}</Text>
        <Text style={styles.itemAmount}>{formatNaira(amount)}</Text>
      </View>
      <View style={styles.track}>
        <View style={[styles.fill, { width: `${Math.min(100, progress)}%`, backgroundColor: color }]} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.surface,
    borderRadius: radius.panel,
    padding: spacing.xl,
    borderWidth: 1,
    borderColor: colors.borderLight,
    marginHorizontal: spacing.lg,
    gap: spacing.lg,
  },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.sm },
  title: { fontFamily: typography.headingFont, fontSize: 18, color: colors.text },
  period: { fontFamily: typography.fontFamilyMedium, fontSize: 12, color: colors.muted },
  totalRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center" },
  totalLabel: { fontFamily: typography.fontFamily, fontSize: 13, color: colors.muted },
  total: { fontFamily: typography.fontFamilyBold, fontSize: 16, color: colors.text },
  items: { gap: spacing.lg },
  item: { gap: spacing.sm },
  itemHeader: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", gap: spacing.md },
  itemLabel: { flex: 1, fontFamily: typography.fontFamilySemibold, fontSize: 14, color: colors.text },
  itemAmount: { fontFamily: typography.fontFamilyMedium, fontSize: 13, color: colors.muted },
  track: { height: 6, backgroundColor: colors.borderLight, borderRadius: radius.full, overflow: "hidden" },
  fill: { height: "100%", borderRadius: radius.full },
  messageWrap: { gap: spacing.sm, alignItems: "flex-start" },
  message: { fontFamily: typography.fontFamily, fontSize: 13, color: colors.muted },
  retry: { fontFamily: typography.fontFamilySemibold, color: colors.primary, fontSize: 13 },
});

export default SpendingOverview;
