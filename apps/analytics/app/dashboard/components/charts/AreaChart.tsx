"use client";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip } from "recharts";
import { motion } from "framer-motion";

interface AreaChartProps {
  data: Array<{ date: string; value: number } & Record<string, number | string>>;
  xKey?: string;
  yKeys: string[];
  colors?: string[];
  height?: number;
  stacked?: boolean;
  className?: string;
}

const DEFAULT_COLORS = ["#4f46e5", "#10b981", "#f43f5e", "#f59e0b", "#64748b"];

export default function AreaChartComponent({
  data,
  xKey = "date",
  yKeys,
  colors = DEFAULT_COLORS,
  height = 260,
  stacked = false,
  className = "",
}: AreaChartProps) {
  if (!data.length) {
    return (
      <div className={`h-${height}px flex items-center justify-center ${className}`}>
        <p className="text-slate-500 text-sm">No data available</p>
      </div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className={className}
    >
      <ResponsiveContainer width="100%" height={height}>
        <AreaChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
          <XAxis
            dataKey={xKey}
            tick={{ fontSize: 11, fill: "#64748b" }}
            tickLine={false}
            axisLine={{ stroke: "#e2e8f0" }}
            interval="preserveStartEnd"
          />
          <YAxis
            tick={{ fontSize: 11, fill: "#64748b" }}
            tickLine={false}
            axisLine={false}
            tickFormatter={(value) => {
              if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
              if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
              return value.toString();
            }}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: "#1e293b",
              border: "none",
              borderRadius: "12px",
              boxShadow: "0 8px 30px rgba(15,23,42,0.15)",
              padding: "12px 16px",
            }}
            labelStyle={{ color: "#94a3b8", fontSize: "12px", fontWeight: 500 }}
            itemStyle={{ fontSize: "13px", fontWeight: 600 }}
            formatter={(value: number) => {
              if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
              if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
              return value.toLocaleString();
            }}
          />
          {yKeys.map((key, index) => (
            <Area
              key={key}
              type="monotone"
              dataKey={key}
              fill={colors[index % colors.length]}
              fillOpacity={0.15}
              stroke={colors[index % colors.length]}
              strokeWidth={2}
              isAnimationActive={true}
              animationDuration={800}
              animationEasing="ease-out"
              stackId={stacked ? "a" : undefined}
            />
          ))}
        </AreaChart>
      </ResponsiveContainer>
    </motion.div>
  );
}