"use client";

import { Fragment } from "react";
import { EmptyState, ErrorState } from "./ErrorState";

export interface Column<T> {
  key: string;
  header: string;
  render?: (row: T) => React.ReactNode;
  className?: string;
  /** Right-align numeric columns. */
  numeric?: boolean;
  /** Hide below `sm` to keep the phone layout narrow. */
  hideBelow?: "sm" | "md" | "lg" | "xl";
}

const HIDE_BELOW = {
  sm: "hidden sm:table-cell",
  md: "hidden md:table-cell",
  lg: "hidden lg:table-cell",
  xl: "hidden xl:table-cell",
} as const;

interface DataTableProps<T> {
  columns: Column<T>[];
  data: T[];
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  retrying?: boolean;
  emptyMessage?: string;
  /** True when filters are active, so empty state can say "no matches". */
  filtered?: boolean;
  onRowClick?: (row: T) => void;
  rowKey?: (row: T) => string;
  /**
   * Card layout for phones. When omitted the table scrolls horizontally, which
   * works but forces sideways reading on a 360px screen.
   */
  mobileCard?: (row: T) => React.ReactNode;
}

/**
 * The list primitive.
 *
 * The three states are now distinct, which they were not before: a failed
 * request used to render as an empty table, so an API outage was
 * indistinguishable from "no results yet".
 */
export function DataTable<T>({
  columns,
  data,
  loading,
  error,
  onRetry,
  retrying,
  emptyMessage = "There is nothing here yet.",
  filtered,
  onRowClick,
  rowKey,
  mobileCard,
}: DataTableProps<T>) {
  if (error) {
    return (
      <ErrorState
        message={error}
        onRetry={onRetry}
        retrying={retrying}
      />
    );
  }

  // Skeleton rather than a spinner: the page keeps its shape, so content does
  // not jump when the data lands, and the column count is visible immediately.
  if (loading) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[var(--shadow-card)]">
        <div className="border-b border-slate-100 bg-slate-50/50 px-4 py-3">
          <div className="h-3 w-28 animate-pulse rounded bg-slate-200" />
        </div>
        <ul className="divide-y divide-slate-50">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="flex items-center gap-4 px-4 py-4">
              {columns.slice(0, 4).map((col) => (
                <div
                  key={col.key}
                  className="h-3.5 flex-1 animate-pulse rounded bg-slate-100"
                />
              ))}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  if (data.length === 0) {
    return <EmptyState message={emptyMessage} filtered={filtered} />;
  }

  return (
    <>
      {/*
        Phone layout. Rendered above the table and hidden from `md` up, so
        each row becomes a card instead of a horizontally scrolled strip.
      */}
      {mobileCard && (
        <ul className="space-y-3 md:hidden">
          {data.map((row, i) => (
            <li key={rowKey ? rowKey(row) : i}>
              {onRowClick ? (
                <button
                  type="button"
                  onClick={() => onRowClick(row)}
                  className="block w-full rounded-xl border border-slate-200 bg-white p-4 text-left shadow-[var(--shadow-card)] transition-colors hover:border-primary/40"
                >
                  {mobileCard(row)}
                </button>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-[var(--shadow-card)]">
                  {mobileCard(row)}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <div
        className={`overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[var(--shadow-card)] ${
          mobileCard ? "hidden md:block" : ""
        }`}
      >
        <div className="scroll-x">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/60">
                {columns.map((col) => (
                  <th
                    key={col.key}
                    scope="col"
                    className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider text-text-secondary ${
                      col.numeric ? "text-right" : "text-left"
                    } ${col.hideBelow ? HIDE_BELOW[col.hideBelow] : ""} ${col.className ?? ""}`}
                  >
                    {col.header}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.map((row, i) => (
                <Fragment key={rowKey ? rowKey(row) : i}>
                  <tr
                    onClick={onRowClick ? () => onRowClick(row) : undefined}
                    tabIndex={onRowClick ? 0 : undefined}
                    onKeyDown={
                      onRowClick
                        ? (e) => {
                            if (e.key === "Enter" || e.key === " ") {
                              e.preventDefault();
                              onRowClick(row);
                            }
                          }
                        : undefined
                    }
                    className={`border-b border-slate-50 last:border-0 transition-colors ${
                      onRowClick
                        ? "cursor-pointer hover:bg-primary/[0.03] focus-visible:bg-primary/[0.03]"
                        : ""
                    }`}
                  >
                    {columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-3 align-middle text-text-primary ${
                          col.numeric ? "tabular text-right" : "text-left"
                        } ${col.hideBelow ? HIDE_BELOW[col.hideBelow] : ""} ${col.className ?? ""}`}
                      >
                        {col.render
                          ? col.render(row)
                          : String(
                              (row as Record<string, unknown>)[col.key] ?? "",
                            )}
                      </td>
                    ))}
                  </tr>
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
