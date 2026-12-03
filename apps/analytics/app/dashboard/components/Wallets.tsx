"use client";
import { useMetricsRange } from "../../../hooks/useAnalytics";
import { useDateRange } from "../../../hooks/useDateRange";
import { fmtCompactCurrency, getWalletBalances } from "../../../lib/formatters";
import StatCard from "./StatCard";
import ChartCard from "./ChartCard";
import LineChart from "./charts/LineChart";
import DonutChart from "./charts/DonutChart";
import { CreditCard, PiggyBank, Shield, Wallet } from "lucide-react";

export default function Wallets() {
  const { from, to } = useDateRange();
  const { data: snapshots, isLoading, error } = useMetricsRange(from, to);
  const latest = snapshots?.[snapshots.length - 1];

  const walletTrendData = snapshots?.map((s) => ({
    date: s.date.slice(5, 10),
    spend: typeof s.totalSpendBalance === "string" ? parseFloat(s.totalSpendBalance) : s.totalSpendBalance,
    savings: typeof s.totalSavingsBalance === "string" ? parseFloat(s.totalSavingsBalance) : s.totalSavingsBalance,
    emergency: typeof s.totalEmergencyBalance === "string" ? parseFloat(s.totalEmergencyBalance) : s.totalEmergencyBalance,
    flex: typeof s.totalFlexBalance === "string" ? parseFloat(s.totalFlexBalance) : s.totalFlexBalance,
  })) || [];

  const walletBalances = latest ? getWalletBalances(latest) : [];

  // Calculate trends
  const lastWallet = walletTrendData[walletTrendData.length - 1];
  const prevWallet = walletTrendData[walletTrendData.length - 2];
  const spendTrend = lastWallet && prevWallet
    ? ((lastWallet.spend - prevWallet.spend) / (prevWallet.spend || 1)) * 100
    : 0;

  const savingsTrend = lastWallet && prevWallet
    ? ((lastWallet.savings - prevWallet.savings) / (prevWallet.savings || 1)) * 100
    : 0;

  const emergencyTrend = lastWallet && prevWallet
    ? ((lastWallet.emergency - prevWallet.emergency) / (prevWallet.emergency || 1)) * 100
    : 0;

  const flexTrend = lastWallet && prevWallet
    ? ((lastWallet.flex - prevWallet.flex) / (prevWallet.flex || 1)) * 100
    : 0;

  if (isLoading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading wallets data">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5 animate-pulse">
              <div className="h-3 w-1/3 bg-slate-200 rounded mb-3" />
              <div className="h-8 w-3/4 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm animate-pulse h-72" />
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm animate-pulse h-72" />
        </div>
      </div>
    );
  }

  if (error || !latest) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Spend wallet"
            value={<span className="text-slate-400">—</span>}
            icon={<CreditCard className="w-5 h-5 text-primary" />}
            color="text-primary"
          />
          <StatCard
            label="Savings wallet"
            value={<span className="text-slate-400">—</span>}
            icon={<PiggyBank className="w-5 h-5 text-savings" />}
            color="text-savings"
          />
          <StatCard
            label="Emergency wallet"
            value={<span className="text-slate-400">—</span>}
            icon={<Shield className="w-5 h-5 text-emergency" />}
            color="text-emergency"
          />
          <StatCard
            label="Flex wallet"
            value={<span className="text-slate-400">—</span>}
            icon={<Wallet className="w-5 h-5 text-flex" />}
            color="text-flex"
          />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="Wallet balance trends" subtitle={`${walletTrendData.length} days`} empty={!walletTrendData.length} emptyMessage="No wallet trend data for this range">
            <LineChart
              data={walletTrendData}
              xKey="date"
              yKeys={["spend", "savings", "emergency", "flex"]}
              colors={["#4f46e5", "#10b981", "#f43f5e", "#f59e0b"]}
              height={260}
              showLegend
            />
          </ChartCard>

          <ChartCard title="Balance distribution" subtitle="Current snapshot" empty={!walletBalances.length} emptyMessage="No wallet balance data available">
            <DonutChart data={walletBalances} height={260} />
          </ChartCard>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Wallet Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Spend wallet"
          value={fmtCompactCurrency(latest.totalSpendBalance)}
          icon={<CreditCard className="w-5 h-5 text-primary" />}
          color="text-primary"
          trend={spendTrend !== 0 ? { value: Math.round(Math.abs(spendTrend)), isPositive: spendTrend >= 0 } : undefined}
        />
        <StatCard
          label="Savings wallet"
          value={fmtCompactCurrency(latest.totalSavingsBalance)}
          icon={<PiggyBank className="w-5 h-5 text-savings" />}
          color="text-savings"
          trend={savingsTrend !== 0 ? { value: Math.round(Math.abs(savingsTrend)), isPositive: savingsTrend >= 0 } : undefined}
        />
        <StatCard
          label="Emergency wallet"
          value={fmtCompactCurrency(latest.totalEmergencyBalance)}
          icon={<Shield className="w-5 h-5 text-emergency" />}
          color="text-emergency"
          trend={emergencyTrend !== 0 ? { value: Math.round(Math.abs(emergencyTrend)), isPositive: emergencyTrend >= 0 } : undefined}
        />
        <StatCard
          label="Flex wallet"
          value={fmtCompactCurrency(latest.totalFlexBalance)}
          icon={<Wallet className="w-5 h-5 text-flex" />}
          color="text-flex"
          trend={flexTrend !== 0 ? { value: Math.round(Math.abs(flexTrend)), isPositive: flexTrend >= 0 } : undefined}
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Wallet balance trends" subtitle={`${walletTrendData.length} days`} empty={!walletTrendData.length} emptyMessage="No wallet trend data for this range">
          <LineChart
            data={walletTrendData}
            xKey="date"
            yKeys={["spend", "savings", "emergency", "flex"]}
            colors={["#4f46e5", "#10b981", "#f43f5e", "#f59e0b"]}
            height={260}
            showLegend
          />
        </ChartCard>

        <ChartCard title="Balance distribution" subtitle="Current snapshot" empty={!walletBalances.length} emptyMessage="No wallet balance data available">
          <DonutChart data={walletBalances} height={260} />
        </ChartCard>
      </div>
    </div>
  );
}