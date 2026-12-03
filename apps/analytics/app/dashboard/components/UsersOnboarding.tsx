"use client";
import { useMetricsRange } from "../../../hooks/useAnalytics";
import { useDateRange } from "../../../hooks/useDateRange";
import { fmtNumber, getKycDistribution } from "../../../lib/formatters";
import StatCard from "./StatCard";
import ChartCard from "./ChartCard";
import LineChart from "./charts/LineChart";
import BarChart from "./charts/BarChart";
import { Users, UserCheck, UserX } from "lucide-react";

export default function UsersOnboarding() {
  const { from, to } = useDateRange();
  const { data: snapshots, isLoading, error } = useMetricsRange(from, to);
  const latest = snapshots?.[snapshots.length - 1];

  const signupsData = snapshots?.map((s) => ({
    date: s.date.slice(5, 10),
    value: s.newSignups,
  })) || [];

  const kycData = latest ? getKycDistribution(latest) : [];

  if (isLoading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading users and onboarding data">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {[1, 2].map((i) => (
            <div key={i} className="rounded-2xl border border-slate-200 bg-white p-5 animate-pulse">
              <div className="h-3 w-1/3 bg-slate-200 rounded mb-3" />
              <div className="h-8 w-3/4 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm animate-pulse h-72" />
        <div className="rounded-2xl border border-slate-200 bg-white shadow-sm animate-pulse h-72" />
      </div>
    );
  }

  if (error || !latest) {
    return (
      <div className="space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <StatCard
            label="Total registered users"
            value={<span className="text-slate-400">—</span>}
            icon={<Users className="w-5 h-5 text-primary" />}
            color="text-primary"
          />
          <StatCard
            label="Onboarding complete / incomplete"
            value={<span className="text-slate-400">— / —</span>}
            icon={
              <div className="flex gap-1">
                <UserCheck className="w-5 h-5 text-savings" />
                <UserX className="w-5 h-5 text-emergency" />
              </div>
            }
          />
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <ChartCard title="Daily new signups" subtitle={`${signupsData.length} days`} empty emptyMessage="No signup data for this range">
            <LineChart data={signupsData} yKeys={["value"]} colors={["#4f46e5"]} height={260} />
          </ChartCard>

          <ChartCard title="KYC tier distribution" subtitle="Current snapshot" empty emptyMessage="No KYC data available">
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

  return (
    <div className="space-y-6">
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <StatCard
          label="Total registered users"
          value={fmtNumber(latest.totalUsers)}
          icon={<Users className="w-5 h-5 text-primary" />}
          color="text-primary"
        />
        <StatCard
          label="Onboarding complete / incomplete"
          value={`${fmtNumber(latest.onboardingCompleteUsers)} / ${fmtNumber(latest.onboardingIncompleteUsers)}`}
          icon={
            <div className="flex gap-1">
              <UserCheck className="w-5 h-5 text-savings" />
              <UserX className="w-5 h-5 text-emergency" />
            </div>
          }
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Daily new signups" subtitle={`${signupsData.length} days`} empty={!signupsData.length} emptyMessage="No signup data for this range">
          <LineChart data={signupsData} yKeys={["value"]} colors={["#4f46e5"]} height={260} />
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