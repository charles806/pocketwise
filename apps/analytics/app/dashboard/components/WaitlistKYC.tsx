"use client";
import { useMetricsRange } from "../../../hooks/useAnalytics";
import { useDateRange } from "../../../hooks/useDateRange";
import { fmtNumber, getKycDistribution } from "../../../lib/formatters";
import StatCard from "./StatCard";
import ChartCard from "./ChartCard";
import LineChart from "./charts/LineChart";
import BarChart from "./charts/BarChart";
import { Users, UserCheck, UserPlus } from "lucide-react";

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

  // Calculate trends
  const lastWaitlist = waitlistData[waitlistData.length - 1];
  const prevWaitlist = waitlistData[waitlistData.length - 2];
  const waitlistTrend = lastWaitlist && prevWaitlist
    ? ((lastWaitlist.value - prevWaitlist.value) / (prevWaitlist.value || 1)) * 100
    : 0;

  const lastConversion = conversionData[conversionData.length - 1];
  const prevConversion = conversionData[conversionData.length - 2];
  const conversionTrend = lastConversion && prevConversion
    ? ((lastConversion.value - prevConversion.value) / (prevConversion.value || 1)) * 100
    : 0;

  if (isLoading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading waitlist and KYC data">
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
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-2xl border border-slate-200 bg-white shadow-sm animate-pulse h-72" />
          <div className="rounded-2xl border border-slate-200 bg-white p-5 animate-pulse">
            <div className="h-3 w-1/3 bg-slate-200 rounded mb-3" />
            <div className="h-8 w-3/4 bg-slate-200 rounded" />
          </div>
        </div>
      </div>
    );
  }

  if (error || !latest) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            label="Waitlist size"
            value={<span className="text-slate-400">—</span>}
            icon={<Users className="w-5 h-5 text-primary" />}
            color="text-primary"
          />
          <StatCard
            label="Conversion rate"
            value={<span className="text-slate-400">—</span>}
            icon={<UserCheck className="w-5 h-5 text-savings" />}
            color="text-savings"
          />
          <StatCard
            label="New signups"
            value={<span className="text-slate-400">—</span>}
            icon={<UserPlus className="w-5 h-5 text-primary" />}
            color="text-primary"
          />
          <StatCard
            label="KYC completion"
            value={<span className="text-slate-400">—</span>}
            icon={<UserCheck className="w-5 h-5 text-savings" />}
            color="text-savings"
          />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="Waitlist size over time" subtitle={`${waitlistData.length} days`} empty={!waitlistData.length} emptyMessage="No waitlist data for this range">
            <LineChart data={waitlistData} yKeys={["value"]} colors={["#4f46e5"]} height={260} />
          </ChartCard>

          <ChartCard title="Conversion rate over time" subtitle={`${conversionData.length} days`} empty={!conversionData.length} emptyMessage="No conversion data for this range">
            <LineChart data={conversionData} yKeys={["value"]} colors={["#10b981"]} height={260} />
          </ChartCard>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="New waitlist signups" subtitle={`${newWaitlistData.length} days`} empty={!newWaitlistData.length} emptyMessage="No new signup data for this range">
            <BarChart
              data={newWaitlistData.map((d) => ({ name: d.date, value: d.value, color: "#4f46e5" }))}
              xKey="name"
              yKey="value"
              colorKey="color"
              height={260}
            />
          </ChartCard>

          <ChartCard title="KYC tier distribution" subtitle="Current snapshot" empty={!kycData.length} emptyMessage="No KYC data available">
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

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard
            label="KYC completion rate"
            value={`${kycCompletionRate.toFixed(1)}%`}
            icon={<UserCheck className="w-5 h-5 text-savings" />}
            color="text-savings"
          />
          <StatCard
            label="Total waitlist size"
            value={latest ? fmtNumber(latest.waitlistSize) : <span className="text-slate-400">—</span>}
            icon={<Users className="w-5 h-5 text-primary" />}
            color="text-primary"
            trend={waitlistTrend !== 0 ? { value: Math.round(Math.abs(waitlistTrend)), isPositive: waitlistTrend >= 0 } : undefined}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="Waitlist size"
          value={fmtNumber(latest.waitlistSize)}
          icon={<Users className="w-5 h-5 text-primary" />}
          color="text-primary"
          trend={waitlistTrend !== 0 ? { value: Math.round(Math.abs(waitlistTrend)), isPositive: waitlistTrend >= 0 } : undefined}
        />
        <StatCard
          label="Conversion rate"
          value={`${(latest.conversionRate * 100).toFixed(1)}%`}
          icon={<UserCheck className="w-5 h-5 text-savings" />}
          color="text-savings"
          trend={conversionTrend !== 0 ? { value: Math.round(Math.abs(conversionTrend)), isPositive: conversionTrend >= 0 } : undefined}
        />
        <StatCard
          label="New waitlist signups"
          value={fmtNumber(latest.newWaitlistSignups)}
          icon={<UserPlus className="w-5 h-5 text-primary" />}
          color="text-primary"
        />
        <StatCard
          label="KYC completion rate"
          value={`${kycCompletionRate.toFixed(1)}%`}
          icon={<UserCheck className="w-5 h-5 text-savings" />}
          color="text-savings"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Waitlist size over time" subtitle={`${waitlistData.length} days`} empty={!waitlistData.length} emptyMessage="No waitlist data for this range">
          <LineChart data={waitlistData} yKeys={["value"]} colors={["#4f46e5"]} height={260} />
        </ChartCard>

        <ChartCard title="Conversion rate over time" subtitle={`${conversionData.length} days`} empty={!conversionData.length} emptyMessage="No conversion data for this range">
          <LineChart data={conversionData} yKeys={["value"]} colors={["#10b981"]} height={260} />
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="New waitlist signups" subtitle={`${newWaitlistData.length} days`} empty={!newWaitlistData.length} emptyMessage="No new signup data for this range">
          <BarChart
            data={newWaitlistData.map((d) => ({ name: d.date, value: d.value, color: "#4f46e5" }))}
            xKey="name"
            yKey="value"
            colorKey="color"
            height={260}
          />
        </ChartCard>

        <ChartCard title="KYC tier distribution" subtitle="Current snapshot" empty={!kycData.length} emptyMessage="No KYC data available">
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
    </div>
  );
}