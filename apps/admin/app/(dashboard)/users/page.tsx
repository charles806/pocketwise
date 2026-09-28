"use client";

import { useRouter } from "next/navigation";
import { useUsers, type UsersQuery } from "../../../lib/hooks";
import { DataTable, type Column } from "../../../components/ui/DataTable";
import { Pagination } from "../../../components/ui/Pagination";
import { FilterBar, FilterSelect } from "../../../components/ui/FilterBar";
import { Badge } from "../../../components/ui/Badge";
import { formatDate } from "../../../lib/utils";
import { useListState } from "../../../lib/use-list-state";
import type { UserListItem } from "../../../lib/types";

const DEFAULTS = {
  page: "1",
  limit: "25",
  q: "",
  kycTier: "",
  isFrozen: "",
};

/**
 * Filter and pagination state lives in the query string, so a filtered view
 * can be shared with a colleague or bookmarked, and the browser back button
 * steps through filter changes instead of leaving the page. It also keeps the
 * client's page in step with the server's, which is what makes the API's
 * page-1 audit gating meaningful.
 */
export default function UsersPage() {
  const router = useRouter();
  const { state, setParam, reset } = useListState(DEFAULTS);
  const { data, isLoading, isFetching, error, refetch } = useUsers(
    toQuery(state),
  );

  const hasFilters = state.q !== "" || state.kycTier !== "" || state.isFrozen !== "";

  const columns: Column<UserListItem>[] = [
    {
      key: "name",
      header: "Name",
      render: (row) => (
        <span className="font-medium text-text-primary">
          {row.firstName} {row.lastName}
        </span>
      ),
    },
    {
      key: "email",
      header: "Email",
      // Long addresses are the first thing to blow out a narrow table.
      className: "break-all",
    },
    { key: "phone", header: "Phone", hideBelow: "lg" },
    { key: "accountNumber", header: "Account #", hideBelow: "xl" },
    {
      key: "kycTier",
      header: "KYC",
      render: (row) => (
        <Badge
          variant={row.kycTier >= 2 ? "success" : row.kycTier >= 1 ? "warning" : "neutral"}
        >
          Tier {row.kycTier}
        </Badge>
      ),
    },
    {
      key: "isFrozen",
      header: "Status",
      render: (row) =>
        row.isFrozen ? (
          <Badge variant="error">Frozen</Badge>
        ) : (
          <Badge variant="success">Active</Badge>
        ),
    },
    {
      key: "createdAt",
      header: "Joined",
      hideBelow: "md",
      render: (row) => (
        <span className="text-text-secondary">{formatDate(row.createdAt)}</span>
      ),
    },
  ];

  return (
    <div>
      <h1 className="page-header">Users</h1>
      <p className="page-subheader">Manage user accounts and KYC status.</p>

      <div className="mt-6">
        <FilterBar
          searchPlaceholder="Search by email, phone, account…"
          searchValue={state.q}
          onSearchChange={(q) => setParam("q", q)}
          hasActiveFilters={hasFilters}
          onClear={reset}
        >
          <FilterSelect
            label="KYC"
            value={state.kycTier}
            onChange={(v) => setParam("kycTier", v)}
            options={[
              { label: "All tiers", value: "" },
              { label: "Tier 0", value: "0" },
              { label: "Tier 1", value: "1" },
              { label: "Tier 2", value: "2" },
            ]}
          />
          <FilterSelect
            label="Status"
            value={state.isFrozen}
            onChange={(v) => setParam("isFrozen", v)}
            options={[
              { label: "All", value: "" },
              { label: "Active", value: "false" },
              { label: "Frozen", value: "true" },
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
          onRowClick={(row) => router.push(`/users/${row.id}`)}
          rowKey={(row) => row.id}
          mobileCard={(row) => (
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
                {row.isFrozen ? (
                  <Badge variant="error">Frozen</Badge>
                ) : (
                  <Badge variant="success">Active</Badge>
                )}
              </div>
              <div className="flex flex-wrap items-center gap-2 text-xs text-text-secondary">
                <Badge
                  variant={row.kycTier >= 2 ? "success" : row.kycTier >= 1 ? "warning" : "neutral"}
                >
                  Tier {row.kycTier}
                </Badge>
                {row.accountNumber && (
                  <span className="tabular">{row.accountNumber}</span>
                )}
                <span>Joined {formatDate(row.createdAt)}</span>
              </div>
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

function toQuery(state: typeof DEFAULTS): UsersQuery {
  return {
    page: Number(state.page),
    limit: Number(state.limit),
    q: state.q || undefined,
    kycTier: state.kycTier === "" ? undefined : Number(state.kycTier),
    isFrozen:
      state.isFrozen === "" ? undefined : state.isFrozen === "true",
  };
}

function errorMessage(error: unknown): string | null {
  if (!error) return null;
  return error instanceof Error ? error.message : "Could not load users.";
}
