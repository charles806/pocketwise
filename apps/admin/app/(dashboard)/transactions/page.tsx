"use client";

import { useState } from "react";
import { useTransactions, type TransactionsQuery } from "../../../lib/hooks";
import { DataTable } from "../../../components/ui/DataTable";
import { Pagination } from "../../../components/ui/Pagination";
import { FilterBar, FilterSelect, FilterDate } from "../../../components/ui/FilterBar";
import { Badge } from "../../../components/ui/Badge";
import { StatCard } from "../../../components/ui/StatCard";
import { formatNaira, formatDateTime } from "../../../lib/utils";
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

const columns = [
  {
    key: "user",
    header: "User",
    render: (row: TransactionListItem) => (
      <span className="font-medium text-text-primary">
        {row.user.userName || row.user.email}
      </span>
    ),
  },
  {
    key: "type",
    header: "Type",
    render: (row: TransactionListItem) => (
      <Badge variant="info">{row.type.replace(/_/g, " ")}</Badge>
    ),
  },
  {
    key: "amount",
    header: "Amount",
    render: (row: TransactionListItem) => (
      <span className="font-semibold text-text-primary">
        {formatNaira(row.amount)}
      </span>
    ),
  },
  {
    key: "status",
    header: "Status",
    render: (row: TransactionListItem) => (
      <Badge
        variant={
          row.status === "success"
            ? "success"
            : row.status === "failed"
              ? "error"
              : "warning"
        }
      >
        {row.status}
      </Badge>
    ),
  },
  {
    key: "reference",
    header: "Reference",
    render: (row: TransactionListItem) => (
      <span className="text-text-secondary font-mono text-xs">
        {row.reference.slice(0, 16)}…
      </span>
    ),
  },
  {
    key: "createdAt",
    header: "Date",
    render: (row: TransactionListItem) => (
      <span className="text-text-secondary">{formatDateTime(row.createdAt)}</span>
    ),
  },
];

export default function TransactionsPage() {
  const [query, setQuery] = useState<TransactionsQuery>({ page: 1, limit: 25 });
  const { data, isLoading } = useTransactions(query);

  const update = (patch: Partial<TransactionsQuery>) =>
    setQuery((prev) => ({ ...prev, ...patch, page: patch.page ?? 1 }));

  return (
    <div>
      <h1 className="page-header">Transactions</h1>
      <p className="page-subheader">Monitor all transactions across the platform.</p>

      {/* Summary cards */}
      {data?.summary && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
          <StatCard
            label="Total Volume"
            value={formatNaira(data.summary.totalAmount)}
          />
          <StatCard
            label="Successful"
            value={data.summary.successCount.toLocaleString()}
          />
          <StatCard
            label="Pending"
            value={data.summary.pendingCount.toLocaleString()}
          />
          <StatCard
            label="Failed"
            value={data.summary.failedCount.toLocaleString()}
          />
        </div>
      )}

      {/* Filters */}
      <div className="mt-6">
        <FilterBar
          searchPlaceholder="Search by email, username, reference…"
          searchValue={query.q ?? ""}
          onSearchChange={(q) => update({ q })}
        >
          <FilterSelect
            label="Type"
            value={query.type ?? ""}
            onChange={(type) => update({ type: type || undefined })}
            options={typeOptions}
          />
          <FilterSelect
            label="Status"
            value={query.status ?? ""}
            onChange={(status) => update({ status: status || undefined })}
            options={statusOptions}
          />
          <FilterDate
            label="From"
            value={query.from ?? ""}
            onChange={(from) => update({ from: from || undefined })}
          />
          <FilterDate
            label="To"
            value={query.to ?? ""}
            onChange={(to) => update({ to: to || undefined })}
          />
        </FilterBar>
      </div>

      {/* Table */}
      <div className="mt-4">
        <DataTable
          columns={columns}
          data={data?.transactions ?? []}
          loading={isLoading}
          emptyMessage="No transactions match your filters."
          rowKey={(row) => row.id}
        />
      </div>

      {data?.pagination && (
        <div className="mt-2">
          <Pagination
            page={data.pagination.page}
            totalPages={data.pagination.totalPages}
            totalCount={data.pagination.totalCount}
            limit={data.pagination.limit}
            onPageChange={(p) => update({ page: p })}
          />
        </div>
      )}
    </div>
  );
}
