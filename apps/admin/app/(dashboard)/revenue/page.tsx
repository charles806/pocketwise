"use client";

import { useState } from "react";
import { useRevenueSummary, type RevenueQuery } from "../../../lib/hooks";
import { StatCard } from "../../../components/ui/StatCard";
import { formatNaira, formatDate } from "../../../lib/utils";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { DollarSign, Banknote, AlertTriangle, CheckCircle2, Info } from "lucide-react";

const groupByOptions = [
  { label: "Daily", value: "day" },
  { label: "Weekly", value: "week" },
  { label: "Monthly", value: "month" },
];

export default function RevenuePage() {
  const [query, setQuery] = useState<RevenueQuery>({
    groupBy: "day",
  });
  const { data, isLoading } = useRevenueSummary(query);

  const chartData =
    data?.trend.map((p) => ({
      date: formatDate(p.period),
      revenue: p.totalFees / 100,
      txCount: p.txCount,
    })) ?? [];

  return (
    <div>
      <h1 className="page-header">Revenue</h1>
      <p className="page-subheader">Fee revenue and reconciliation status.</p>

      {/* Stat cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-6">
        <StatCard
          label="Total Fees"
          value={data ? formatNaira(data.summary.totalFees / 100) : "—"}
          icon={<DollarSign size={18} className="text-primary" />}
        />
        <StatCard
          label="Transactions"
          value={data?.summary.totalTxCount.toLocaleString() ?? "—"}
          icon={<Banknote size={18} className="text-primary" />}
        />
        <StatCard
          label="Funds in Revenue Account"
          hint="Live total held in the provider account, not an amount owed to PocketWise."
          value={data?.liveBalance != null ? formatNaira(data.liveBalance) : "Unavailable"}
          icon={<Banknote size={18} className="text-emerald-500" />}
        />
        <StatCard
          label="Unallocated"
          hint="Balance minus fees already settled. Expected to be non-zero in normal operation."
          value={
            data?.unexplained != null
              ? formatNaira(data.unexplained)
              : "Unavailable"
          }
          icon={
            data?.reconciled ? (
              <CheckCircle2 size={18} className="text-emerald-500" />
            ) : (
              <AlertTriangle size={18} className="text-amber-500" />
            )
          }
        />
      </div>

      {/*
        The two figures are not expected to agree. Settled fees are a lower
        bound on what the revenue account holds, so a non-zero gap is the normal
        state and must not read as an incident. It is shown for context, not
        as an alarm.
      */}
      {data?.liveBalanceError && (
        <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
          <Info size={18} className="text-slate-400 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-text-secondary">{data.liveBalanceError}</p>
        </div>
      )}

      {data?.liveBalance != null && (
        <div className="mt-4 p-4 rounded-xl bg-slate-50 border border-slate-200 flex items-start gap-3">
          <Info size={18} className="text-slate-400 mt-0.5 flex-shrink-0" />
          <p className="text-sm text-text-secondary">
            Fees settled to date total{" "}
            <span className="tabular font-medium text-text-primary">
              {formatNaira(data.summary.totalFees / 100)}
            </span>{" "}
            and the revenue account currently holds{" "}
            <span className="tabular font-medium text-text-primary">
              {formatNaira(data.liveBalance)}
            </span>
            . The difference of{" "}
            <span className="tabular font-medium text-text-primary">
              {formatNaira(data.unexplained ?? 0)}
            </span>{" "}
            is money received but not yet allocated to a fee, which is expected
            between settlements.
          </p>
        </div>
      )}

      {/* Chart */}
      <div className="mt-6 bg-white rounded-xl border border-slate-200 shadow-[var(--shadow-card)] p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-sm font-semibold text-text-primary">
            Fee Revenue Trend
          </h2>
          <div className="flex gap-1 bg-slate-100 rounded-lg p-0.5">
            {groupByOptions.map((opt) => (
              <button
                key={opt.value}
                onClick={() => setQuery((prev) => ({ ...prev, groupBy: opt.value as RevenueQuery["groupBy"] }))}
                className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                  query.groupBy === opt.value
                    ? "bg-white text-primary shadow-sm"
                    : "text-text-secondary hover:text-text-primary"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {isLoading ? (
          <div className="h-64 flex items-center justify-center">
            <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
          </div>
        ) : chartData.length === 0 ? (
          <div className="h-64 flex items-center justify-center text-sm text-text-secondary">
            No revenue data for this period.
          </div>
        ) : (
          <ResponsiveContainer width="100%" height={320}>
            <AreaChart data={chartData}>
              <defs>
                <linearGradient id="feeGradient" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#4f46e5" stopOpacity={0.2} />
                  <stop offset="100%" stopColor="#4f46e5" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis
                dataKey="date"
                tick={{ fontSize: 12, fill: "#94a3b8" }}
                tickLine={false}
                axisLine={{ stroke: "#e2e8f0" }}
              />
              <YAxis
                tick={{ fontSize: 12, fill: "#94a3b8" }}
                tickLine={false}
                axisLine={false}
                tickFormatter={(v: number) => `₦${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip
                contentStyle={{
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  boxShadow: "0 4px 12px rgba(0,0,0,0.05)",
                  fontSize: "13px",
                }}
                formatter={(value: number) => [formatNaira(value), "Fees"]}
              />
              <Area
                type="monotone"
                dataKey="revenue"
                stroke="#4f46e5"
                strokeWidth={2}
                fill="url(#feeGradient)"
              />
            </AreaChart>
          </ResponsiveContainer>
        )}
      </div>
    </div>
  );
}
