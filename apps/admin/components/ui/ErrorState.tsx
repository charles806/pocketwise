"use client";

import { AlertTriangle, RefreshCw, Inbox, SearchX } from "lucide-react";

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
  retrying?: boolean;
}

/**
 * Inline error panel.
 *
 * Every list in this app used to render "no results" on a failed request, so
 * an outage was indistinguishable from an empty database. This is the explicit
 * failure state, kept visually distinct from the empty state below.
 */
export function ErrorState({
  title = "Something went wrong",
  message,
  onRetry,
  retrying,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center gap-4 rounded-2xl border border-red-200 bg-red-50 px-6 py-14 text-center"
    >
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-red-100 text-red-600">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </span>
      <div className="max-w-md space-y-1.5">
        <p className="text-base font-semibold text-red-900">{title}</p>
        <p className="text-sm text-red-700">{message}</p>
      </div>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          disabled={retrying}
          className="btn-danger-ghost"
        >
          <RefreshCw
            className={`h-4 w-4 ${retrying ? "animate-spin" : ""}`}
            aria-hidden="true"
          />
          {retrying ? "Retrying…" : "Try again"}
        </button>
      )}
    </div>
  );
}

interface EmptyStateProps {
  title?: string;
  message: string;
  /** True when filters are hiding rows that do exist. */
  filtered?: boolean;
  action?: React.ReactNode;
}

export function EmptyState({
  title = "Nothing here yet",
  message,
  filtered,
  action,
}: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-14 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-500">
        {filtered ? (
          <SearchX className="h-6 w-6" aria-hidden="true" />
        ) : (
          <Inbox className="h-6 w-6" aria-hidden="true" />
        )}
      </span>
      <div className="max-w-md space-y-1.5">
        <p className="text-base font-semibold text-text-primary">
          {filtered ? "No matches" : title}
        </p>
        <p className="text-sm text-text-secondary">{message}</p>
      </div>
      {action}
    </div>
  );
}
