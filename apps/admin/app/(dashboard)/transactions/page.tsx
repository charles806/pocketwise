"use client";

import { useTransactions, type TransactionsQuery } from "../../../lib/hooks";
import { DataTable, type Column } from "../../../components/ui/DataTable";
import { Pagination } from "../../../components/ui/Pagination";
import {
  FilterBar,
  FilterSelect,
  FilterDate,
} from "../../../components/ui/FilterBar";
import { Badge } from "../../../components/ui/Badge";
import { StatCard } from "../../../components/ui/StatCard";
import { formatNaira, formatDateTime } from "../../../lib/utils";
import { useListState } from "../../../lib/use-list-state";
import type { TransactionListItem } from "../../../lib/types";

const typeOptions = [
  { label: "All types", value: "" },
  { label: "Deposit", value: "deposit" },
  { label: "Withdrawal", value: "withdrawal" },
  { label: "Transfer", value: "transfer" },
  { label: "Internal Transfer", value: "internal_transfer" },
  { label: "Fee", value: "fee" },
  { label: "Referral Credit", value: "referral_credit" },
  { label: "Split Credit", value: "split_credit" },
  { label: "Goal Completion", value: "goal_completion" },
  { label: "Promo Credit", value: "promo_credit" },
];

const statusOptions = [
  { label: "All statuses", value: "" },
  { label: "Success", value: "success" },
  { label: "Pending", value: "pending" },
  { label: "Failed", value: "failed" },
];

const DEFAULTS = {
  page: "1",
  limit: "25",
  q: "",
  type: "",
  status: "",
  from: "",
  to: "",
};

function statusVariant(status: string) {
  return status === "success"
    ? ("success" as const)
    : status === "failed"
      ? ("error" as const)
      : ("warning" as const);
}

export default function TransactionsPage() {
  const { state, setParam, reset } = useListState(DEFAULTS);
  const { data, isLoading, isFetching, error, refetch } = useTransactions(
    toQuery(state),
  );

  const hasFilters =
    state.q !== "" ||
    state.type !== "" ||
    state.status !== "" ||
    state.from !== "" ||
    state.to !== "";

  const columns: Column<TransactionListItem>[] = [
    {
      key: "user",
      header: "User",
      render: (row) => (
        <span className="font-medium text-text-primary">
          {row.user.userName || row.user.email}
        </span>
      ),
    },
    {
      key: "type",
      header: "Type",
      render: (row) => (
        <Badge variant="info">{row.type.replace(/_/g, " ")}</Badge>
      ),
    },
    {
      key: "amount",
      header: "Amount",
      numeric: true,
      render: (row) => (
        <span className="font-semibold text-text-primary">
          {formatNaira(row.amount)}
        </span>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (row) => (
        <Badge variant={statusVariant(row.status)}>{row.status}</Badge>
      ),
    },
    {
      key: "reference",
      header: "Reference",
      hideBelow: "lg",
      render: (row) => (
        <span className="font-mono text-xs text-text-secondary">
          {row.reference.slice(0, 16)}…
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Date",
      hideBelow: "md",
      render: (row) => (
        <span className="text-text-secondary">{formatDateTime(row.createdAt)}</span>
      ),
    },
  ];

  return (
    <div>
      <h1 className="page-header">Transactions</h1>
      <p className="page-subheader">Monitor all transactions across the platform.</p>

      {/*
        The summary reflects the current filters, not all time. That was
        ambiguous before — "Total Volume" sat above a filtered table with no
        indication which set it described.
      */}
      {data?.summary && (
        <div className="mt-6 grid grid-cols-2 gap-4 md:grid-cols-4">
          <StatCard
            label="Total Volume"
            hint={hasFilters ? "For the current filters" : undefined}
            value={formatNaira(data.summary.totalAmount)}
          />
          <StatCard
            label="Successful"
            value={data.summary.successCount.toLocaleString()}
            tone="positive"
          />
          <StatCard
            label="Pending"
            value={data.summary.pendingCount.toLocaleString()}
            tone={data.summary.pendingCount > 0 ? "warning" : "neutral"}
          />
          <StatCard
            label="Failed"
            value={data.summary.failedCount.toLocaleString()}
            tone={data.summary.failedCount > 0 ? "warning" : "neutral"}
          />
        </div>
      )}

      <div className="mt-6">
        <FilterBar
          searchPlaceholder="Search by email, username, reference…"
          searchValue={state.q}
          onSearchChange={(q) => setParam("q", q)}
          hasActiveFilters={hasFilters}
          onClear={reset}
        >
          <FilterSelect
            label="Type"
            value={state.type}
            onChange={(v) => setParam("type", v)}
            options={typeOptions}
          />
          <FilterSelect
            label="Status"
            value={state.status}
            onChange={(v) => setParam("status", v)}
            options={statusOptions}
          />
          <FilterDate
            label="From"
            value={state.from}
            onChange={(v) => setParam("from", v)}
          />
          <FilterDate
            label="To"
            value={state.to}
            onChange={(v) => setParam("to", v)}
          />
        </FilterBar>
      </div>

      <div className="mt-4">
        <DataTable
          columns={columns}
          data={data?.transactions ?? []}
          loading={isLoading}
          error={errorMessage(error)}
          onRetry={() => void refetch()}
          retrying={isFetching}
          emptyMessage="No transactions match these filters."
          filtered={hasFilters}
          rowKey={(row) => row.id}
          mobileCard={(row) => (
            <div className="space-y-2">
              <div className="flex items-start justify-between gap-3">
                <p className="min-w-0 truncate font-medium text-text-primary">
                  {row.user.userName || row.user.email}
                </p>
                <Badge variant={statusVariant(row.status)}>{row.status}</Badge>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="tabular text-sm font-semibold text-text-primary">
                  {formatNaira(row.amount)}
                </span>
                <Badge variant="info">{row.type.replace(/_/g, " ")}</Badge>
              </div>
              <p className="text-xs text-text-secondary">
                {formatDateTime(row.createdAt)} ·{" "}
                <span className="font-mono">{row.reference.slice(0, 16)}…</span>
              </p>
            </div>
          )}
        />
      </div>

      {data?.pagination && (
        <div className="mt-2 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-[var(--shadow-card)]">
          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            totalCount={data.pagination.totalCount}
            limit={data.pagination.limit}
            onPageChange={(p) => setParam("page", String(p))}
            onLimitChange={(n) => setParam("limit", String(n))}
          />
        </div>
      )}
    </div>
  );
}

function toQuery(state: typeof DEFAULTS): TransactionsQuery {
  return {
    page: Number(state.page),
    limit: Number(state.limit),
    q: state.q || undefined,
    type: state.type || undefined,
    status: state.status || undefined,
    from: state.from || undefined,
    to: state.to || undefined,
  };
}

function errorMessage(error: unknown): string | null {
  if (!error) return null;
  return error instanceof Error
    ? error.message
    : "Could not load transactions.";
}
