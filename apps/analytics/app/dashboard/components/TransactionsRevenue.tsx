"use client";
import { useMetricsRange } from "../../../hooks/useAnalytics";
import { useDateRange } from "../../../hooks/useDateRange";
import { getTransactionVolumes } from "../../../lib/formatters";
import ChartCard from "./ChartCard";
import LineChart from "./charts/LineChart";
import AreaChart from "./charts/AreaChart";
import BarChart from "./charts/BarChart";
import { DollarSign } from "lucide-react";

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

  if (isLoading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading transactions and revenue data">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200/70 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.06)] animate-pulse h-72" />
          <div className="rounded-2xl border border-slate-200/70 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.06)] animate-pulse h-72" />
        </div>
        <div className="rounded-2xl border border-slate-200/70 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.06)] animate-pulse h-72" />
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
      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Daily successful transaction count" subtitle={`${countData.length} days`}>
          <LineChart data={countData} yKeys={["value"]} colors={["#4f46e5"]} height={260} />
        </ChartCard>

        <ChartCard title="Daily successful transaction volume" subtitle={`${volumeData.length} days`}>
          <AreaChart data={volumeData} yKeys={["value"]} colors={["#10b981"]} height={260} />
        </ChartCard>
      </div>

      <ChartCard title="Volume by transaction type" subtitle="Current period breakdown">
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
          <DollarSign className="w-12 h-12 text-slate-300 mb-4" />
          <p className="text-slate-500 mb-2">Fee revenue tracking coming soon</p>
          <p className="text-sm text-slate-400">This metric is not yet available in the backend.</p>
        </div>
      </ChartCard>
    </div>
  );
}