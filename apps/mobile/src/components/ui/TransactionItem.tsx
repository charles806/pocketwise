import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CreditCard,
  Wallet,
} from "lucide-react-native";
import { typography } from "@/constants/theme";
import { formatNaira, formatTimeAgo } from "@/utils/format";
import type { Transaction } from "@/types";

interface TransactionItemProps {
  transaction: Transaction;
  onPress: (tx: Transaction) => void;
}

export function TransactionItem({ transaction, onPress }: TransactionItemProps) {
  const { type, direction, amount, reason, status, createdAt, counterpartyName } =
    transaction;
  const isExpense = type !== "fund_wallet";
  const isFailed = status === "failed";

  const Icon =
    direction === "received" ? (
      <View style={[styles.iconWrap, { backgroundColor: "#ecfdf5" }]}>
        <ArrowDownLeft size={18} color="#059669" strokeWidth={2.5} />
      </View>
    ) : type === "fund_wallet" ? (
      <View style={[styles.iconWrap, { backgroundColor: "#eef2ff" }]}>
        <Wallet size={18} color="#4f46e5" strokeWidth={2.5} />
      </View>
    ) : (
      <View style={[styles.iconWrap, { backgroundColor: "#f1f5f9" }]}>
        <ArrowUpRight size={18} color="#64748b" strokeWidth={2.5} />
      </View>
    );

  return (
    <Pressable style={styles.row} onPress={() => onPress(transaction)}>
      {Icon}
      <View style={styles.textCol}>
        <Text style={[styles.name, isFailed && styles.nameFailed]} numberOfLines={1}>
          {type === "fund_wallet"
            ? "Deposit"
            : direction === "sent"
              ? counterpartyName || "Transfer"
              : counterpartyName || "Received"}
        </Text>
        <Text style={styles.detail} numberOfLines={1}>
          {reason || formatTimeAgo(createdAt)}
          {status === "failed" ? " · Failed" : ""}
        </Text>
      </View>
      <Text
        style={[
          styles.amount,
          isExpense ? styles.amountExpense : styles.amountIncome,
          isFailed && styles.nameFailed,
        ]}
      >
        {isExpense ? "-" : "+"}
        {formatNaira(amount)}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderBottomWidth: 1,
    borderBottomColor: "#f1f5f9",
  },
  iconWrap: {
    width: 44,
    height: 44,
    borderRadius: 14,
    justifyContent: "center",
    alignItems: "center",
  },
  textCol: { flex: 1 },
  name: {
    fontSize: 14,
    fontWeight: "600",
    color: "#0f172a",
    fontFamily: typography.fontFamilySemibold,
  },
  nameFailed: { color: "#94a3b8" },
  detail: {
    fontSize: 12,
    color: "#64748b",
    fontFamily: typography.fontFamily,
    marginTop: 2,
  },
  amount: {
    fontSize: 14,
    fontWeight: "700",
    fontFamily: typography.fontFamilyBold,
  },
  amountExpense: { color: "#0f172a" },
  amountIncome: { color: "#059669" },
});