"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationProps {
  page: number;
  totalPages: number;
  totalCount: number;
  limit: number;
  onPageChange: (page: number) => void;
  onLimitChange?: (limit: number) => void;
}

const PAGE_SIZES = [10, 25, 50, 100];

/**
 * Page controls.
 *
 * Two fixes over the previous version: the buttons are 40px rather than 32px
 * (below the comfortable touch target, and unusable with a thumb), and the
 * row count is `aria-live` so a screen reader hears the result set change when
 * a page is turned.
 */
export function Pagination({
  page,
  totalPages,
  totalCount,
  limit,
  onPageChange,
  onLimitChange,
}: PaginationProps) {
  if (totalCount === 0) return null;

  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, totalCount);

  const pages: (number | "gap")[] = [];
  if (totalPages <= 7) {
    for (let i = 1; i <= totalPages; i++) pages.push(i);
  } else {
    pages.push(1);
    if (page > 3) pages.push("gap");
    for (
      let i = Math.max(2, page - 1);
      i <= Math.min(totalPages - 1, page + 1);
      i++
    ) {
      pages.push(i);
    }
    if (page < totalPages - 2) pages.push("gap");
    pages.push(totalPages);
  }

  const navBtn =
    "flex h-10 min-w-10 items-center justify-center rounded-lg border border-slate-200 bg-white text-text-secondary transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40";

  return (
    <div className="flex flex-col gap-3 border-t border-slate-100 px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p aria-live="polite" className="tabular text-text-secondary">
        Showing <span className="font-medium text-text-primary">{start}</span>–
        <span className="font-medium text-text-primary">{end}</span> of{" "}
        <span className="font-medium text-text-primary">{totalCount}</span>
      </p>

      <div className="flex flex-wrap items-center gap-3">
        {onLimitChange && (
          <label className="flex items-center gap-2 text-xs text-text-secondary">
            <span className="whitespace-nowrap">Per page</span>
            <select
              value={String(limit)}
              onChange={(e) => onLimitChange(Number(e.target.value))}
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm text-text-primary"
            >
              {PAGE_SIZES.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </label>
        )}

        <nav className="flex items-center gap-1" aria-label="Pagination">
          <button
            type="button"
            onClick={() => onPageChange(page - 1)}
            disabled={page <= 1}
            aria-label="Previous page"
            className={navBtn}
          >
            <ChevronLeft size={16} aria-hidden="true" />
          </button>

          {pages.map((p, i) =>
            p === "gap" ? (
              <span key={`gap-${i}`} className="px-1 text-text-secondary">
                …
              </span>
            ) : (
              <button
                type="button"
                key={p}
                onClick={() => onPageChange(p)}
                aria-current={p === page ? "page" : undefined}
                className={`tabular h-10 min-w-10 rounded-lg border px-2 text-sm font-medium transition-colors ${
                  p === page
                    ? "border-primary bg-primary text-white"
                    : "border-slate-200 bg-white text-text-secondary hover:bg-slate-50"
                }`}
              >
                {p}
              </button>
            ),
          )}

          <button
            type="button"
            onClick={() => onPageChange(page + 1)}
            disabled={page >= totalPages}
            aria-label="Next page"
            className={navBtn}
          >
            <ChevronRight size={16} aria-hidden="true" />
          </button>
        </nav>
      </div>
    </div>
  );
}
