import type { ReactNode } from "react";

interface StatCardProps {
  label: string;
  value: string;
  icon?: ReactNode;
  accent?: string;
  /**
   * A sentence explaining what the number does and does not mean. Used where a
   * bare figure invites the wrong conclusion — a total held in an account is
   * not an amount owed, for example.
   */
  hint?: string;
  tone?: "neutral" | "warning" | "positive";
}

const TONE = {
  neutral: "text-text-primary",
  warning: "text-amber-600",
  positive: "text-emerald-600",
} as const;

export function StatCard({
  label,
  value,
  icon,
  accent,
  hint,
  tone = "neutral",
}: StatCardProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-[var(--shadow-card)]">
      <div className="mb-2 flex items-center justify-between gap-2">
        <span className="text-xs font-semibold uppercase tracking-wider text-text-secondary">
          {label}
        </span>
        {icon && (
          <div
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg"
            style={{ backgroundColor: accent ?? "var(--color-primary-light)" }}
            aria-hidden="true"
          >
            {icon}
          </div>
        )}
      </div>
      <p
        className={`tabular font-jakarta text-2xl font-bold ${TONE[tone]}`}
      >
        {value}
      </p>
      {hint && (
        <p className="mt-2 text-xs leading-relaxed text-text-secondary">
          {hint}
        </p>
      )}
    </div>
  );
}
