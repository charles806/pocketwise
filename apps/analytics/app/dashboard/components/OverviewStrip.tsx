"use client";
import { useTodayMetrics } from "../../../hooks/useAnalytics";
import { fmtNumber, fmtCompactCurrency, fmtPercent } from "../../../lib/formatters";
import StatCard from "./StatCard";
import { BarChart3, Zap, Target, Users } from "lucide-react";
import { motion } from "framer-motion";

interface OverviewCardConfig {
  label: string;
  icon: React.ReactNode;
  color: string;
  bgColor: string;
  value: (overview: NonNullable<ReturnType<typeof useTodayMetrics>["data"]>) => string | number;
  trend?: (overview: NonNullable<ReturnType<typeof useTodayMetrics>["data"]>) => { value: number; isPositive: boolean } | undefined;
}

const CARD_CONFIGS: OverviewCardConfig[] = [
  {
    label: "Today's New Signups",
    icon: <BarChart3 className="w-5 h-5" aria-hidden="true" />,
    color: "text-primary",
    bgColor: "bg-primary/10",
    value: (o) => fmtNumber(o.newSignups),
    trend: (o) => o.newSignups > 0 ? { value: 100, isPositive: true } : undefined,
  },
  {
    label: "Today's Transaction Volume",
    icon: <Zap className="w-5 h-5" aria-hidden="true" />,
    color: "text-savings",
    bgColor: "bg-savings/10",
    value: (o) => fmtCompactCurrency(o.successfulTransactionVolume),
    trend: (o) => o.successfulTransactionVolume > 0 ? { value: 50, isPositive: true } : undefined,
  },
  {
    label: "Active Savings Goals",
    icon: <Target className="w-5 h-5" aria-hidden="true" />,
    color: "text-flex",
    bgColor: "bg-flex/10",
    value: (o) => fmtNumber(o.activeGoals),
    trend: (o) => o.activeGoals > 0 ? { value: 20, isPositive: true } : undefined,
  },
  {
    label: "Waitlist Conversion",
    icon: <Users className="w-5 h-5" aria-hidden="true" />,
    color: "text-emergency",
    bgColor: "bg-emergency/10",
    value: (o) => fmtPercent(o.conversionRate, 1),
    trend: (o) => o.conversionRate > 0 ? { value: 5, isPositive: true } : undefined,
  },
];

export default function OverviewStrip() {
  const { data: overview, isLoading, error } = useTodayMetrics();

  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" role="status" aria-label="Loading overview metrics">
        {[1, 2, 3, 4].map((i) => (
          <motion.div key={i} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}>
            <div className="rounded-2xl border border-slate-200 bg-white p-5 animate-pulse">
              <div className="flex items-center justify-between">
                <div className="h-3 w-1/3 bg-slate-200 rounded mb-3" />
                <div className="h-8 w-3/4 bg-slate-200 rounded" />
              </div>
            </div>
          </motion.div>
        ))}
      </div>
    );
  }

  if (error || !overview) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" role="status" aria-label="Overview metrics unavailable">
        {CARD_CONFIGS.map((config, index) => (
          <StatCard
            key={index}
            label={config.label}
            value={<span className="text-slate-400">—</span>}
            icon={config.icon}
            color={config.color}
          />
        ))}
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" role="region" aria-label="Overview metrics">
      {CARD_CONFIGS.map((config, index) => (
        <motion.div
          key={index}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1], delay: index * 0.05 }}
        >
          <StatCard
            label={config.label}
            value={config.value(overview)}
            icon={
              <div className={`w-9 h-9 rounded-xl ${config.bgColor} flex items-center justify-center ${config.color}`}>
                {config.icon}
              </div>
            }
            trend={config.trend ? config.trend(overview) : undefined}
          />
        </motion.div>
      ))}
    </div>
  );
}