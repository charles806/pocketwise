"use client";
import { useMetricsRange } from "../../../hooks/useAnalytics";
import { useDateRange } from "../../../hooks/useDateRange";
import { fmtNumber, getGoalsStatus } from "../../../lib/formatters";
import StatCard from "./StatCard";
import ChartCard from "./ChartCard";
import LineChart from "./charts/LineChart";
import BarChart from "./charts/BarChart";
import DonutChart from "./charts/DonutChart";
import { Target, PauseCircle, CheckCircle2 } from "lucide-react";

export default function SavingsGoals() {
  const { from, to } = useDateRange();
  const { data: snapshots, isLoading, error } = useMetricsRange(from, to);
  const latest = snapshots?.[snapshots.length - 1];

  const completedData = snapshots?.map((s) => ({
    date: s.date.slice(5, 10),
    value: s.completedGoals,
  })) || [];

  const goalsStatus = latest ? getGoalsStatus(latest) : [];

  if (isLoading) {
    return (
      <div className="space-y-6" role="status" aria-label="Loading savings goals data">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[1, 2, 3].map((i) => (
            <div key={i} className="rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_4px_24px_rgba(15,23,42,0.06)] animate-pulse">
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
      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Active"
          value={fmtNumber(latest.activeGoals)}
          icon={<Target className="w-5 h-5 text-primary" />}
          color="var(--color-primary)"
        />
        <StatCard
          label="Paused"
          value={fmtNumber(latest.pausedGoals)}
          icon={<PauseCircle className="w-5 h-5 text-flex" />}
          color="var(--color-flex)"
        />
        <StatCard
          label="Completed"
          value={fmtNumber(latest.completedGoals)}
          icon={<CheckCircle2 className="w-5 h-5 text-savings" />}
          color="var(--color-savings)"
        />
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <ChartCard title="Goals status" subtitle="Current distribution">
          <DonutChart data={goalsStatus} height={260} />
        </ChartCard>

        <ChartCard title="Completed goals over time" subtitle={`${completedData.length} days`}>
          <BarChart
            data={completedData.map((d) => ({ name: d.date, value: d.value, color: "#4f46e5" }))}
            xKey="name"
            yKey="value"
            colorKey="color"
            height={260}
          />
        </ChartCard>
      </div>

      {/* Goal completion rate */}
      <ChartCard title="Goal completion rate" subtitle="Completed / Active over time">
        <LineChart
          data={snapshots?.map((s) => ({
            date: s.date.slice(5, 10),
            value: s.activeGoals > 0 ? (s.completedGoals / s.activeGoals) * 100 : 0,
            completed: s.completedGoals,
            active: s.activeGoals,
          })) || []}
          xKey="date"
          yKeys={["value"]}
          colors={["#10b981"]}
          height={260}
        />
      </ChartCard>
    </div>
  );
}