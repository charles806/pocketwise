"use client";
import { useMetricsRange } from "../../../hooks/useAnalytics";
import { useDateRange } from "../../../hooks/useDateRange";
import { fmtNumber, fmtCompactCurrency, getTransactionVolumes } from "../../../lib/formatters";
import StatCard from "./StatCard";
import ChartCard from "./ChartCard";
import LineChart from "./charts/LineChart";
import AreaChart from "./charts/AreaChart";
import BarChart from "./charts/BarChart";
import { DollarSign, CreditCard, ArrowUpRight } from "lucide-react";

export default function TransactionsRevenue() {
  const { from, to } = useDateRange();
  const { data: snapshots, isLoading, error } = useMetricsRange(from, to);
  const latest = snapshots?.[snapshots.length - 1];

  const countData = snapshots?.map((s) => ({
    date: s.date.slice(5, 10),
    value: s.successfulTransactionCount,
  })) || [];

  const volumeData = snapshots?.map((s) => ({
    date: s.date.slice(5, 10),
    value: typeof s.successfulTransactionVolume === "string" ? parseFloat(s.successfulTransactionVolume) : s.successfulTransactionVolume,
  })) || [];

  const volumeByType = latest ? getTransactionVolumes(latest) : [];

  // Calculate trends
  const lastCount = countData[countData.length - 1];
  const prevCount = countData[countData.length - 2];
  const countTrend = lastCount && prevCount
    ? ((lastCount.value - prevCount.value) / (prevCount.value || 1)) * 100
    : 0;

  const lastVolume = volumeData[volumeData.length - 1];
  const prevVolume = volumeData[volumeData.length - 2];
  const volumeTrend = lastVolume && prevVolume
    ? ((lastVolume.value - prevVolume.value) / (prevVolume.value || 1)) * 100
    : 0;

  if (isLoading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading transactions and revenue data">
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
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm animate-pulse h-72" />
      </div>
    );
  }

  if (error || !latest) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Successful transactions"
            value={<span className="text-slate-400">—</span>}
            icon={<CreditCard className="w-5 h-5 text-primary" />}
            color="text-primary"
          />
          <StatCard
            label="Transaction volume"
            value={<span className="text-slate-400">—</span>}
            icon={<DollarSign className="w-5 h-5 text-savings" />}
            color="text-savings"
          />
          <StatCard
            label="Deposit volume"
            value={<span className="text-slate-400">—</span>}
            icon={<ArrowUpRight className="w-5 h-5 text-savings" />}
            color="text-savings"
          />
          <StatCard
            label="Transfer volume"
            value={<span className="text-slate-400">—</span>}
            icon={<ArrowUpRight className="w-5 h-5 text-flex" />}
            color="text-flex"
          />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="Daily successful transaction count" subtitle={`${countData.length} days`} empty emptyMessage="No transaction data for this range">
            <LineChart data={countData} yKeys={["value"]} colors={["#4f46e5"]} height={260} />
          </ChartCard>

          <ChartCard title="Daily successful transaction volume" subtitle={`${volumeData.length} days`} empty emptyMessage="No volume data for this range">
            <AreaChart data={volumeData} yKeys={["value"]} colors={["#10b981"]} height={260} />
          </ChartCard>
        </div>

        <ChartCard title="Volume by transaction type" subtitle="Current period breakdown" empty={!volumeByType.length} emptyMessage="No transaction type data available">
          <BarChart
            data={volumeByType.map((v) => ({
              name: v.type,
              value: v.volume,
              count: v.count,
              color: v.color,
            }))}
            xKey="name"
            yKey="value"
            colorKey="color"
            height={260}
          />
        </ChartCard>

        {/* Placeholder for fee revenue */}
        <ChartCard title="Fee revenue tracking" subtitle="Coming soon">
          <div className="h-64 flex flex-col items-center justify-center text-center p-8">
            <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-4">
              <DollarSign className="w-6 h-6 text-slate-400" />
            </div>
            <p className="text-slate-500 mb-2">Fee revenue tracking coming soon</p>
            <p className="text-sm text-slate-400">This metric is not yet available in the backend.</p>
          </div>
        </ChartCard>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Successful transactions"
          value={fmtNumber(latest.successfulTransactionCount)}
          icon={<CreditCard className="w-5 h-5 text-primary" />}
          color="text-primary"
          trend={countTrend !== 0 ? { value: Math.round(Math.abs(countTrend)), isPositive: countTrend >= 0 } : undefined}
        />
        <StatCard
          label="Transaction volume"
          value={fmtCompactCurrency(latest.successfulTransactionVolume)}
          icon={<DollarSign className="w-5 h-5 text-savings" />}
          color="text-savings"
          trend={volumeTrend !== 0 ? { value: Math.round(Math.abs(volumeTrend)), isPositive: volumeTrend >= 0 } : undefined}
        />
        <StatCard
          label="Deposit volume"
          value={fmtCompactCurrency(latest.depositVolume)}
          icon={<ArrowUpRight className="w-5 h-5 text-savings" />}
          color="text-savings"
        />
        <StatCard
          label="Transfer volume"
          value={fmtCompactCurrency(latest.transferVolume)}
          icon={<ArrowUpRight className="w-5 h-5 text-flex" />}
          color="text-flex"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Daily successful transaction count" subtitle={`${countData.length} days`} empty={!countData.length} emptyMessage="No transaction data for this range">
          <LineChart data={countData} yKeys={["value"]} colors={["#4f46e5"]} height={260} />
        </ChartCard>

        <ChartCard title="Daily successful transaction volume" subtitle={`${volumeData.length} days`} empty={!volumeData.length} emptyMessage="No volume data for this range">
          <AreaChart data={volumeData} yKeys={["value"]} colors={["#10b981"]} height={260} />
        </ChartCard>
      </div>

      <ChartCard title="Volume by transaction type" subtitle="Current period breakdown" empty={!volumeByType.length} emptyMessage="No transaction type data available">
        <BarChart
          data={volumeByType.map((v) => ({
            name: v.type,
            value: v.volume,
            count: v.count,
            color: v.color,
          }))}
          xKey="name"
          yKey="value"
          colorKey="color"
          height={260}
        />
      </ChartCard>

      {/* Placeholder for fee revenue */}
      <ChartCard title="Fee revenue tracking" subtitle="Coming soon">
        <div className="h-64 flex flex-col items-center justify-center text-center p-8">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-4">
            <DollarSign className="w-6 h-6 text-slate-400" />
          </div>
          <p className="text-slate-500 mb-2">Fee revenue tracking coming soon</p>
          <p className="text-sm text-slate-400">This metric is not yet available in the backend.</p>
        </div>
      </ChartCard>
    </div>
  );
}