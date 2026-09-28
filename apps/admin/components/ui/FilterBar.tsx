"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Search, SlidersHorizontal, X } from "lucide-react";

interface FilterBarProps {
  searchPlaceholder?: string;
  searchValue: string;
  onSearchChange: (value: string) => void;
  children?: ReactNode;
  /** True when any filter differs from its default, enabling "Clear". */
  hasActiveFilters?: boolean;
  onClear?: () => void;
}

/**
 * Search plus filter controls.
 *
 * The extra filters collapse behind a disclosure on phones. Previously all
 * controls were always visible, which pushed the results table below the fold
 * on a 360px screen and left the most important control (search) competing
 * with five dropdowns for the same row.
 *
 * The text input is uncontrolled-looking (it holds local state and debounces
 * upward) because the committed value lives in the URL: pushing a
 * `router.replace` per keystroke would re-render the table on every character
 * and fight the browser's own history handling.
 */
export function FilterBar({
  searchPlaceholder = "Search…",
  searchValue,
  onSearchChange,
  children,
  hasActiveFilters,
  onClear,
}: FilterBarProps) {
  const [expanded, setExpanded] = useState(false);
  const [draft, setDraft] = useState(searchValue);
  const [debounced, setDebounced] = useState(searchValue);
  const first = useRef(true);

  // Adopt external changes (Clear, back button) without clobbering typing.
  useEffect(() => {
    if (searchValue !== debounced) {
      setDraft(searchValue);
      setDebounced(searchValue);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchValue]);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const t = setTimeout(() => onSearchChange(draft), 350);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [draft]);

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <div className="relative min-w-0 flex-1 sm:max-w-xs">
          <Search
            size={16}
            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
          <input
            type="search"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder={searchPlaceholder}
            aria-label={searchPlaceholder}
            className="input pl-9"
          />
        </div>

        {children && (
          <button
            type="button"
            onClick={() => setExpanded((v) => !v)}
            aria-expanded={expanded}
            aria-controls="filter-panel"
            className="btn-secondary md:hidden"
          >
            <SlidersHorizontal size={16} aria-hidden="true" />
            Filters
            {hasActiveFilters && (
              <span
                className="ml-0.5 h-2 w-2 rounded-full bg-primary"
                aria-label="Filters active"
              />
            )}
          </button>
        )}

        {/* Always visible from `md` up. */}
        {children && (
          <div className="hidden flex-wrap items-center gap-3 md:flex">
            {children}
            {hasActiveFilters && onClear && (
              <button type="button" onClick={onClear} className="btn-ghost">
                <X size={14} aria-hidden="true" />
                Clear
              </button>
            )}
          </div>
        )}
      </div>

      {children && expanded && (
        <div
          id="filter-panel"
          className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-3 md:hidden"
        >
          {children}
          {hasActiveFilters && onClear && (
            <button type="button" onClick={onClear} className="btn-ghost">
              <X size={14} aria-hidden="true" />
              Clear
            </button>
          )}
        </div>
      )}
    </div>
  );
}

interface FilterSelectProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  options: { label: string; value: string }[];
}

/**
 * A labelled select. The label is visually hidden on phones because a
 * placeholder-like "All" is ambiguous next to four other dropdowns, but it
 * stays in the accessibility tree.
 */
export function FilterSelect({
  label,
  value,
  onChange,
  options,
}: FilterSelectProps) {
  const id = `filter-${label.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div className="flex min-w-0 items-center gap-2">
      <label
        htmlFor={id}
        className="whitespace-nowrap text-xs font-medium text-text-secondary max-sm:sr-only"
      >
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input min-w-[9rem] max-sm:min-w-0 max-sm:flex-1"
      >
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
      </select>
    </div>
  );
}

interface FilterDateProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
}

export function FilterDate({ label, value, onChange }: FilterDateProps) {
  const id = `filter-${label.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div className="flex min-w-0 items-center gap-2">
      <label
        htmlFor={id}
        className="whitespace-nowrap text-xs font-medium text-text-secondary max-sm:sr-only"
      >
        {label}
      </label>
      <input
        id={id}
        type="date"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="input max-sm:min-w-0 max-sm:flex-1"
      />
    </div>
  );
}
