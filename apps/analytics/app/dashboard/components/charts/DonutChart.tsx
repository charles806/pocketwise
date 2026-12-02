"use client";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, Legend } from "recharts";
import { motion } from "framer-motion";

interface DonutChartProps {
  data: Array<{ name: string; value: number; color: string }>;
  height?: number;
  innerRadius?: number;
  outerRadius?: number;
  showLegend?: boolean;
  className?: string;
}

export default function DonutChartComponent({
  data,
  height = 260,
  innerRadius = 70,
  outerRadius = 100,
  showLegend = true,
  className = "",
}: DonutChartProps) {
  if (!data.length || data.every((d) => d.value === 0)) {
    return (
      <div className={`h-${height}px flex items-center justify-center ${className}`}>
        <p className="text-slate-500 text-sm">No data available</p>
      </div>
    );
  }

  const total = data.reduce((sum, d) => sum + d.value, 0);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.5 }}
      className={className}
    >
      <ResponsiveContainer width="100%" height={height}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={innerRadius}
            outerRadius={outerRadius}
            paddingAngle={2}
            dataKey="value"
            nameKey="name"
            label={({ name, percent }) => (
              <div className="text-center">
                <p className="text-xs font-semibold text-slate-900">{name}</p>
                <p className="text-xs text-slate-500">{(percent * 100).toFixed(1)}%</p>
              </div>
            )}
            labelLine={false}
            isAnimationActive={true}
            animationDuration={800}
            animationEasing="ease-out"
          >
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Pie>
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
              layout="vertical"
              align="right"
              verticalAlign="middle"
              iconType="circle"
              iconSize={8}
              wrapperStyle={{ paddingRight: 20 }}
              formatter={(value) => {
                const entry = data.find((d) => d.name === value);
                const pct = entry ? ((entry.value / total) * 100).toFixed(1) : '0.0';
                return (
                  <span style={{ color: "#475569", fontSize: "12px" }}>
                    {value} ({pct}%)
                  </span>
                );
              }}
            />
          )}
        </PieChart>
      </ResponsiveContainer>
    </motion.div>
  );
}