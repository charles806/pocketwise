import { View, Text, TouchableOpacity, ActivityIndicator } from "react-native";
import { useQuery } from "@tanstack/react-query";
import { ShoppingBag, CreditCard, ArrowDownLeft, ReceiptText, ArrowRight } from "lucide-react-native";
import { useAuth } from "@/context/AuthContext";
import { api } from "@/services/api";
import { typography } from "@/constants/theme";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";

function formatNaira(amount: number) {
  return `₦${(amount ?? 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

interface TransactionItemProps {
  title: string;
  time: string;
  amount: string;
  type: "income" | "expense";
  icon: React.ReactNode;
  iconBg: string;
}

const TransactionItem = ({ title, time, amount, type, icon, iconBg }: TransactionItemProps) => (
  <View
    style={{
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingVertical: 14,
      borderBottomWidth: 1,
      borderBottomColor: "#f8fafc",
    }}
  >
    <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
      <View
        style={{
          width: 42,
          height: 42,
          borderRadius: 14,
          backgroundColor: iconBg,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        {icon}
      </View>
      <View>
        <Text style={{ fontFamily: typography.fontFamilySemibold, fontSize: 15, color: "#0f172a" }}>
          {title}
        </Text>
        <Text style={{ fontFamily: typography.fontFamily, fontSize: 12, color: "#94a3b8", marginTop: 2 }}>
          {time}
        </Text>
      </View>
    </View>
    <Text
      style={{
        fontSize: 15,
        fontFamily: typography.fontFamilyBold,
        color: type === "income" ? "#10b981" : "#f43f5e",
      }}
    >
      {type === "income" ? `+${amount}` : `-${amount}`}
    </Text>
  </View>
);

interface Transaction {
  id: string;
  type: string;
  direction: string;
  amount: number;
  reason: string | null;
  createdAt: string;
}

export const RecentTransactions = () => {
  const { accessToken } = useAuth();
  const { data: transactions, isLoading, refetch } = useQuery({
    queryKey: ["transactions", accessToken, "wallet-recent"],
    queryFn: ({ signal }) =>
      api.get<{ transactions: Transaction[] }>("/api/v1/transactions", undefined, { signal }),
    select: (result) => result?.transactions?.slice(0, 5) ?? [],
    enabled: !!accessToken,
    retry: false,
  });

  return (
    <View
      style={{
        backgroundColor: "#fff",
        borderRadius: 24,
        padding: 20,
        borderWidth: 1,
        borderColor: "#f1f5f9",
        marginHorizontal: 16,
        shadowColor: "#0f172a",
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.04,
        shadowRadius: 8,
        elevation: 1,
      }}
    >
      <View style={{ flexDirection: "row", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
        <Text style={{ fontFamily: typography.headingFont, fontSize: 20, color: "#0f172a" }}>
          Recent Transactions
        </Text>
        <TouchableOpacity>
          <Text style={{ fontFamily: typography.fontFamilyBold, fontSize: 13, color: "#4f46e5" }}>
            See all
          </Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View style={{ alignItems: "center", paddingVertical: 30 }}>
          <ActivityIndicator color="#4f46e5" />
        </View>
      ) : accessToken && !transactions ? (
        <EmptyState
          title="Couldn't load recent transactions"
          action={<Button title="Try again" size="md" variant="ghost" onPress={() => void refetch()} />}
        />
      ) : !transactions?.length ? (
        <View style={{ alignItems: "center", paddingVertical: 30 }}>
          <View
            style={{
              width: 56,
              height: 56,
              borderRadius: 16,
              backgroundColor: "#f1f5f9",
              alignItems: "center",
              justifyContent: "center",
              marginBottom: 14,
            }}
          >
            <ReceiptText size={26} color="#94a3b8" />
          </View>
          <Text style={{ fontFamily: typography.fontFamilyBold, fontSize: 15, color: "#0f172a" }}>
            No transactions yet
          </Text>
          <Text
            style={{
              fontFamily: typography.fontFamily,
              fontSize: 12,
              color: "#94a3b8",
              textAlign: "center",
              marginTop: 4,
              marginBottom: 18,
              maxWidth: 260,
            }}
          >
            Add money to your wallet to get started. Your activity will appear here automatically.
          </Text>
          <TouchableOpacity
            style={{
              flexDirection: "row",
              alignItems: "center",
              gap: 8,
              backgroundColor: "#4f46e5",
              paddingHorizontal: 20,
              paddingVertical: 12,
              borderRadius: 14,
            }}
            activeOpacity={0.85}
          >
            <Text style={{ color: "#fff", fontFamily: typography.fontFamilyBold, fontSize: 13 }}>
              Add Money
            </Text>
            <ArrowRight size={16} color="#fff" />
          </TouchableOpacity>
        </View>
      ) : (
        transactions.map((tx, idx) => {
          const isIncome = tx.type === "deposit" || tx.type === "split_credit" || tx.type === "referral_credit";
          const date = new Date(tx.createdAt);
          const timeStr = date.toLocaleDateString("en-NG", { weekday: "short", hour: "numeric", minute: "2-digit" });
          let icon = <ShoppingBag size={18} color="#d97706" />;
          let iconBg = "#fef3c7";
          if (isIncome) {
            icon = <CreditCard size={18} color="#4f46e5" />;
            iconBg = "#eef2ff";
          } else if (tx.type === "withdrawal" || tx.type === "transfer") {
            icon = <ArrowDownLeft size={18} color="#059669" />;
            iconBg = "#d1fae5";
          }
          return (
            <TransactionItem
              key={tx.id || idx}
              title={tx.reason || (isIncome ? "Credit" : "Debit")}
              time={timeStr}
              amount={formatNaira(tx.amount)}
              type={isIncome ? "income" : "expense"}
              icon={icon}
              iconBg={iconBg}
            />
          );
        })
      )}
    </View>
  );
};

export default RecentTransactions;
