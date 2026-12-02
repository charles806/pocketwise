"use client";
import { useMetricsRange } from "../../../hooks/useAnalytics";
import { useDateRange } from "../../../hooks/useDateRange";
import { fmtNumber, getKycDistribution } from "../../../lib/formatters";
import StatCard from "./StatCard";
import ChartCard from "./ChartCard";
import LineChart from "./charts/LineChart";
import BarChart from "./charts/BarChart";
import { Users, UserCheck } from "lucide-react";

export default function WaitlistKYC() {
  const { from, to } = useDateRange();
  const { data: snapshots, isLoading, error } = useMetricsRange(from, to);
  const latest = snapshots?.[snapshots.length - 1];

  const waitlistData = snapshots?.map((s) => ({
    date: s.date.slice(5, 10),
    value: s.waitlistSize,
  })) || [];

  const conversionData = snapshots?.map((s) => ({
    date: s.date.slice(5, 10),
    value: s.conversionRate * 100,
  })) || [];

  const newWaitlistData = snapshots?.map((s) => ({
    date: s.date.slice(5, 10),
    value: s.newWaitlistSignups,
  })) || [];

  const kycData = latest ? getKycDistribution(latest) : [];
  const kycCompletionRate = latest && latest.totalUsers > 0
    ? (latest.kycCompletedUsers / latest.totalUsers) * 100
    : 0;

  if (isLoading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading waitlist and KYC data">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200/70 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.06)] animate-pulse h-72" />
          <div className="rounded-2xl border border-slate-200/70 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.06)] animate-pulse h-72" />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200/70 bg-white shadow-[0_4px_24px_rgba(15,23,42,0.06)] animate-pulse h-72" />
          <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_4px_24px_rgba(15,23,42,0.06)] animate-pulse">
            <div className="h-3 w-1/3 bg-slate-200 rounded mb-3" />
            <div className="h-8 w-3/4 bg-slate-200 rounded" />
          </div>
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
      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Waitlist size over time" subtitle={`${waitlistData.length} days`}>
          <LineChart data={waitlistData} yKeys={["value"]} colors={["#4f46e5"]} height={260} />
        </ChartCard>

        <ChartCard title="Conversion rate over time" subtitle={`${conversionData.length} days`}>
          <LineChart data={conversionData} yKeys={["value"]} colors={["#10b981"]} height={260} />
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="New waitlist signups" subtitle={`${newWaitlistData.length} days`}>
          <BarChart
            data={newWaitlistData.map((d) => ({ name: d.date, value: d.value, color: "#4f46e5" }))}
            xKey="name"
            yKey="value"
            colorKey="color"
            height={260}
          />
        </ChartCard>

        <ChartCard title="KYC tier distribution" subtitle="Current snapshot">
          <BarChart
            data={kycData}
            xKey="name"
            yKey="value"
            colorKey="color"
            horizontal
            height={260}
          />
        </ChartCard>
      </div>

      {/* Stat Card */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          label="KYC completion rate"
          value={`${kycCompletionRate.toFixed(1)}%`}
          icon={<UserCheck className="w-5 h-5 text-savings" />}
          color="var(--color-savings)"
        />
        <StatCard
          label="Total waitlist size"
          value={fmtNumber(latest.waitlistSize)}
          icon={<Users className="w-5 h-5 text-primary" />}
          color="var(--color-primary)"
        />
      </div>
    </div>
  );
}