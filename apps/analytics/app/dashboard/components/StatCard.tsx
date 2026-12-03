"use client";
import { ReactNode } from "react";
import { motion } from "framer-motion";
import { TrendingUp, TrendingDown } from "lucide-react";

interface StatCardProps {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  color?: string;
  trend?: {
    value: number;
    isPositive: boolean;
  };
  className?: string;
}

export default function StatCard({ label, value, icon, color, trend, className = "" }: StatCardProps) {
  // color is used by callers to style the icon via its className
  void color;
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, ease: [0.16, 1, 0.3, 1] }}
      className={`rounded-2xl border border-slate-200 bg-white p-5 shadow-sm hover:shadow-md transition-shadow duration-300 ${className}`}
    >
      <div className="flex items-start justify-between gap-4">
        <div className="flex-1 min-w-0">
          <p className="text-xs font-medium text-slate-500 truncate">{label}</p>
          <div className="flex items-baseline gap-2 mt-1">
            <p className="text-2xl lg:text-3xl font-bold tabular-nums text-slate-900">
              {value}
            </p>
            {trend && (
              <span
                className={`flex items-center gap-1 text-xs font-semibold ${
                  trend.isPositive ? "text-emerald-600" : "text-red-600"
                }`}
              >
                {trend.isPositive ? <TrendingUp className="w-3.5 h-3.5" aria-hidden="true" /> : <TrendingDown className="w-3.5 h-3.5" aria-hidden="true" />}
                {trend.value}%
              </span>
            )}
          </div>
        </div>
        {icon && <div className="flex-shrink-0 ml-4">{icon}</div>}
      </div>
    </motion.div>
  );
}