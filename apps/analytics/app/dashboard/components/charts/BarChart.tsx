"use client";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import { motion } from "framer-motion";

interface BarChartProps {
  data: Array<{ name: string; value: number; color?: string } & Record<string, number | string>>;
  xKey?: string;
  yKey?: string;
  colorKey?: string;
  colors?: string[];
  height?: number;
  horizontal?: boolean;
  showLegend?: boolean;
  radius?: number;
  className?: string;
}

const DEFAULT_COLORS = ["#4f46e5", "#10b981", "#f43f5e", "#f59e0b", "#64748b"];

export default function BarChartComponent({
  data,
  xKey = "name",
  yKey = "value",
  colorKey,
  colors = DEFAULT_COLORS,
  height = 260,
  horizontal = false,
  showLegend = false,
  radius = 6,
  className = "",
}: BarChartProps) {
  if (!data.length) {
    return (
      <div className={`h-${height}px flex items-center justify-center ${className}`}>
        <p className="text-slate-500 text-sm">No data available</p>
      </div>
    );
  }

  // If colorKey is provided, render individual colored bars
  const renderBars = colorKey ? (
    data.map((entry, index) => (
      <Bar
        key={`${xKey}-${index}`}
        dataKey={yKey}
        fill={entry[colorKey] as string}
        radius={horizontal ? [0, radius, radius, 0] : [radius, radius, 0, 0]}
        maxBarSize={48}
        isAnimationActive={true}
        animationDuration={800}
        animationEasing="ease-out"
      >
        {entry.label && <span>{entry.label}</span>}
      </Bar>
    ))
  ) : (
    <Bar
      dataKey={yKey}
      fill={colors[0]}
      radius={horizontal ? [0, radius, radius, 0] : [radius, radius, 0, 0]}
      maxBarSize={48}
      isAnimationActive={true}
      animationDuration={800}
      animationEasing="ease-out"
    />
  );

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className={className}
    >
      <ResponsiveContainer width="100%" height={height}>
        <BarChart
          data={data}
          layout={horizontal ? "vertical" : "horizontal"}
          margin={{ top: 5, right: horizontal ? 20 : 10, left: horizontal ? 0 : 0, bottom: horizontal ? 0 : 0 }}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={!horizontal} horizontal={horizontal} />
          {horizontal ? (
            <>
              <XAxis
                type="number"
                tick={{ fontSize: 11, fill: "#64748b" }}
                tickLine={false}
                axisLine={{ stroke: "#e2e8f0" }}
                tickFormatter={(value) => {
                  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1)}M`;
                  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
                  return value.toString();
                }}
              />
              <YAxis
                dataKey={xKey}
                type="category"
                tick={{ fontSize: 11, fill: "#475569" }}
                tickLine={false}
                axisLine={false}
                width={80}
              />
            </>
          ) : (
            <>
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
            </>
          )}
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
          {showLegend && (
            <Legend
              layout="horizontal"
              align="center"
              verticalAlign="bottom"
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ paddingTop: 10 }}
              formatter={(value) => <span style={{ color: "#475569", fontSize: "12px" }}>{value}</span>}
            />
          )}
          {renderBars}
        </BarChart>
      </ResponsiveContainer>
    </motion.div>
  );
}