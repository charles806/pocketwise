import React, { useState, useEffect } from "react";
import { View, ScrollView } from "react-native";
import { useRouter } from "expo-router";
import { useWallet } from "@/hooks/useWallet";
import { useAuth } from "@/context/AuthContext";
import { BalanceCard } from "@/components/wallet/BalanceCard";
import { WalletCards } from "@/components/wallet/WalletCard";
import { SpendingOverview } from "@/components/wallet/SpendingOverview";
import { RecentTransactions } from "@/components/wallet/RecentTransactions";
import { EmergencyUnlockModal } from "@/components/wallet/EmergencyUnlockModal";
import { Button } from "@/components/ui/Button";
import { EmptyState } from "@/components/ui/EmptyState";
import { getApiUrl } from "@/services/api";

const Wallet = () => {
  const router = useRouter();
  const { accessToken, isLoading: authLoading } = useAuth();
  const { data, isLoading, refetch } = useWallet(accessToken);
  const [splitConfig, setSplitConfig] = useState<any>(null);
  const [emergencyModalVisible, setEmergencyModalVisible] = useState(false);

  useEffect(() => {
    if (!accessToken) return;
    fetch(`${getApiUrl()}/api/v1/wallet-split`, {
      headers: { Authorization: `Bearer ${accessToken}` },
    })
      .then((r) => r.json())
      .then((d) => {
        if (d.success && d.data) setSplitConfig(d.data);
      })
      .catch(() => {});
  }, [accessToken]);

  if (authLoading || !data) {
    return (
      <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
        {authLoading || isLoading ? (
          <ScrollView style={{ flex: 1 }} contentContainerStyle={{ padding: 20, paddingTop: 12, gap: 20 }}>
            <View style={{ height: 190, borderRadius: 28, backgroundColor: "#e2e8f0" }} />
            <View style={{ height: 220, borderRadius: 24, backgroundColor: "#e2e8f0" }} />
            <View style={{ height: 260, borderRadius: 24, backgroundColor: "#e2e8f0" }} />
          </ScrollView>
        ) : (
          <EmptyState
            title="Wallet unavailable"
            subtitle={accessToken ? "Check your connection and try again." : "Sign in to view your wallet."}
            action={accessToken ? <Button title="Try again" size="md" onPress={() => void refetch()} /> : undefined}
          />
        )}
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: "#f8fafc" }}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={{ paddingTop: 4, paddingBottom: 48, gap: 22 }}
        showsVerticalScrollIndicator={false}
      >
        <BalanceCard
          totalBalance={data.totalBalance ?? 0}
          onSend={() => router.push("/wallet/transfer")}
        />
        <WalletCards
          wallets={data.wallets}
          splitConfig={splitConfig}
          onOpenEmergencyModal={() => setEmergencyModalVisible(true)}
        />
        <SpendingOverview />
        <RecentTransactions />
      </ScrollView>

      <EmergencyUnlockModal
        visible={emergencyModalVisible}
        onDone={() => setEmergencyModalVisible(false)}
        onClose={() => setEmergencyModalVisible(false)}
      />
    </View>
  );
};

export default Wallet;
