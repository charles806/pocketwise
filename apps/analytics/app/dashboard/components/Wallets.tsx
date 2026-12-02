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

  if (isLoading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading wallets data">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_4px_24px_rgba(15,23,42,0.06)] animate-pulse">
              <div className="h-3 w-1/3 bg-slate-200 rounded mb-3" />
              <div className="h-8 w-3/4 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200/70 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.06)] animate-pulse h-72" />
          <div className="rounded-2xl border border-slate-200/70 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.06)] animate-pulse h-72" />
        </div>
      </div>
    );
  }

  if (error || !latest) {
    return (
      <div className="text-center text-slate-500 py-12">
        No data available for this range
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Wallet Balance Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Spend"
          value={fmtCompactCurrency(latest.totalSpendBalance)}
          icon={<CreditCard className="w-5 h-5 text-primary" />}
          color="var(--color-primary)"
        />
        <StatCard
          label="Savings"
          value={fmtCompactCurrency(latest.totalSavingsBalance)}
          icon={<PiggyBank className="w-5 h-5 text-savings" />}
          color="var(--color-savings)"
        />
        <StatCard
          label="Emergency"
          value={fmtCompactCurrency(latest.totalEmergencyBalance)}
          icon={<Shield className="w-5 h-5 text-emergency" />}
          color="var(--color-emergency)"
        />
        <StatCard
          label="Flex"
          value={fmtCompactCurrency(latest.totalFlexBalance)}
          icon={<Wallet className="w-5 h-5 text-flex" />}
          color="var(--color-flex)"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Wallet balance trends" subtitle={`${walletTrendData.length} days`}>
          <LineChart
            data={walletTrendData}
            xKey="date"
            yKeys={["spend", "savings", "emergency", "flex"]}
            colors={["#4f46e5", "#10b981", "#f43f5e", "#f59e0b"]}
            height={260}
            showLegend
          />
        </ChartCard>

        <ChartCard title="Balance distribution" subtitle="Current snapshot">
          <DonutChart data={walletBalances} height={260} />
        </ChartCard>
      </div>
    </div>
  );
}