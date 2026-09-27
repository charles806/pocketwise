import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: string;
  icon?: ReactNode;
  accent?: string;
}

export function StatCard({ label, value, icon, accent }: StatCardProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-[var(--shadow-card)] p-5">
      <div className="flex items-center justify-between mb-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
          {label}
        </span>
        {icon && (
          <div
            className="w-8 h-8 rounded-lg flex items-center justify-center"
            style={{ backgroundColor: accent ?? "var(--color-primary-light)" }}
          >
            {icon}
          </div>
        )}
      </div>
      <p className="text-2xl font-bold text-text-primary font-jakarta">
        {value}
      </p>
    </div>
  );
}
