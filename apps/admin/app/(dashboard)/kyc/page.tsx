"use client";

import { useKycUsers, type KycQuery } from "../../../lib/hooks";
import { DataTable, type Column } from "../../../components/ui/DataTable";
import { Pagination } from "../../../components/ui/Pagination";
import { FilterBar, FilterSelect } from "../../../components/ui/FilterBar";
import { Badge } from "../../../components/ui/Badge";
import { formatDate } from "../../../lib/utils";
import { useListState } from "../../../lib/use-list-state";
import type { KycUser } from "../../../lib/types";

const statusBadge: Record<
  string,
  { variant: "success" | "warning" | "neutral"; label: string }
> = {
  verified: { variant: "success", label: "Verified" },
  submitted: { variant: "warning", label: "Submitted" },
  not_started: { variant: "neutral", label: "Not started" },
};

const DEFAULTS = { page: "1", limit: "25", q: "", tier: "", status: "" };

function tierVariant(tier: number) {
  return tier >= 2
    ? ("success" as const)
    : tier >= 1
      ? ("warning" as const)
      : ("neutral" as const);
}

export default function KycPage() {
  const { state, setParam, reset } = useListState(DEFAULTS);
  const { data, isLoading, isFetching, error, refetch } = useKycUsers(
    toQuery(state),
  );

  const hasFilters = state.q !== "" || state.tier !== "" || state.status !== "";

  const columns: Column<KycUser>[] = [
    {
      key: "name",
      header: "Name",
      render: (row) => (
        <span className="font-medium text-text-primary">
          {row.firstName} {row.lastName}
        </span>
      ),
    },
    { key: "email", header: "Email", className: "break-all" },
    {
      key: "kycTier",
      header: "Tier",
      render: (row) => (
        <Badge variant={tierVariant(row.kycTier)}>Tier {row.kycTier}</Badge>
      ),
    },
    {
      key: "kycStatus",
      header: "Status",
      render: (row) => {
        const s = statusBadge[row.kycStatus] ?? {
          variant: "neutral" as const,
          label: "Unknown",
        };
        return <Badge variant={s.variant}>{s.label}</Badge>;
      },
    },
    {
      key: "records",
      header: "Records",
      numeric: true,
      hideBelow: "md",
      render: (row) => (
        <span className="tabular text-text-secondary">{row.kycRecords.length}</span>
      ),
    },
    {
      key: "createdAt",
      header: "Joined",
      hideBelow: "lg",
      render: (row) => (
        <span className="text-text-secondary">{formatDate(row.createdAt)}</span>
      ),
    },
  ];

  return (
    <div>
      <h1 className="page-header">KYC Verification</h1>
      <p className="page-subheader">Track user identity verification status.</p>

      <div className="mt-6">
        <FilterBar
          searchPlaceholder="Search by name, email, phone…"
          searchValue={state.q}
          onSearchChange={(q) => setParam("q", q)}
          hasActiveFilters={hasFilters}
          onClear={reset}
        >
          <FilterSelect
            label="Tier"
            value={state.tier}
            onChange={(v) => setParam("tier", v)}
            options={[
              { label: "All tiers", value: "" },
              { label: "Tier 0", value: "0" },
              { label: "Tier 1", value: "1" },
              { label: "Tier 2", value: "2" },
            ]}
          />
          <FilterSelect
            label="Status"
            value={state.status}
            onChange={(v) => setParam("status", v)}
            options={[
              { label: "All", value: "" },
              { label: "Verified", value: "verified" },
              { label: "Submitted", value: "submitted" },
              { label: "Not started", value: "not_started" },
            ]}
          />
        </FilterBar>
      </div>

      <div className="mt-4">
        <DataTable
          columns={columns}
          data={data?.users ?? []}
          loading={isLoading}
          error={errorMessage(error)}
          onRetry={() => void refetch()}
          retrying={isFetching}
          emptyMessage="No users match these filters."
          filtered={hasFilters}
          rowKey={(row) => row.id}
          mobileCard={(row) => {
            const s = statusBadge[row.kycStatus] ?? {
              variant: "neutral" as const,
              label: "Unknown",
            };
            return (
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate font-medium text-text-primary">
                      {row.firstName} {row.lastName}
                    </p>
                    <p className="truncate text-sm text-text-secondary">
                      {row.email}
                    </p>
                  </div>
                  <Badge variant={s.variant}>{s.label}</Badge>
                </div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
                  <Badge variant={tierVariant(row.kycTier)}>
                    Tier {row.kycTier}
                  </Badge>
                  <span>{row.kycRecords.length} record(s)</span>
                  <span>Joined {formatDate(row.createdAt)}</span>
                </div>
              </div>
            );
          }}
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

function toQuery(state: typeof DEFAULTS): KycQuery {
  return {
    page: Number(state.page),
    limit: Number(state.limit),
    q: state.q || undefined,
    tier: state.tier === "" ? undefined : Number(state.tier),
    status: state.status || undefined,
  };
}

function errorMessage(error: unknown): string | null {
  if (!error) return null;
  return error instanceof Error ? error.message : "Could not load KYC records.";
}
