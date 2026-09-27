import { Inbox } from "lucide-react";

interface EmptyStateProps {
  message?: string;
}

export function EmptyState({
  message = "No results found.",
}: EmptyStateProps) {
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-[var(--shadow-card)] p-12 text-center">
      <Inbox size={32} className="mx-auto text-slate-300 mb-3" />
      <p className="text-text-secondary text-sm">{message}</p>
    </div>
  );
}
