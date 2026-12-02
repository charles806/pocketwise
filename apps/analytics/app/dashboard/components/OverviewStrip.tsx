"use client";
import { useTodayMetrics } from "../../../hooks/useAnalytics";
import { fmtNumber, fmtCompactCurrency, fmtPercent } from "../../../lib/formatters";
import StatCard from "./StatCard";
import { BarChart3, Zap, Target, Users } from "lucide-react";
import { motion } from "framer-motion";

export default function OverviewStrip() {
  const { data: overview, isLoading, error } = useTodayMetrics();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" role="status" aria-label="Loading overview metrics">
        {[1, 2, 3, 4].map((i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
            <div className="rounded-2xl border border-slate-200/70 bg-white p-5 shadow-[0_4px_24px_rgba(15,23,42,0.06)] animate-pulse">
              <div className="h-3 w-1/3 bg-slate-200 rounded mb-3" />
              <div className="h-8 w-3/4 bg-slate-200 rounded" />
            </div>
          </motion.div>
        ))}
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Today's new signups" value="—" icon={<BarChart3 className="w-5 h-5 text-primary" />} color="var(--color-primary)" />
        <StatCard label="Today's tx volume" value="—" icon={<Zap className="w-5 h-5 text-savings" />} color="var(--color-savings)" />
        <StatCard label="Active savings goals" value="—" icon={<Target className="w-5 h-5 text-flex" />} color="var(--color-flex)" />
        <StatCard label="Waitlist conversion" value="—" icon={<Users className="w-5 h-5 text-emergency" />} color="var(--color-emergency)" />
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" role="region" aria-label="Overview metrics">
      <StatCard
        label="Today's new signups"
        value={fmtNumber(overview.newSignups)}
        icon={<BarChart3 className="w-5 h-5 text-primary" />}
        color="var(--color-primary)"
      />
      <StatCard
        label="Today's tx volume"
        value={fmtCompactCurrency(overview.successfulTransactionVolume)}
        icon={<Zap className="w-5 h-5 text-savings" />}
        color="var(--color-savings)"
      />
      <StatCard
        label="Active savings goals"
        value={fmtNumber(overview.activeGoals)}
        icon={<Target className="w-5 h-5 text-flex" />}
        color="var(--color-flex)"
      />
      <StatCard
        label="Waitlist conversion"
        value={fmtPercent(overview.conversionRate, 1)}
        icon={<Users className="w-5 h-5 text-emergency" />}
        color="var(--color-emergency)"
      />
    </div>
  );
}