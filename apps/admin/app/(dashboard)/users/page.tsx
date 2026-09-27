"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useUsers, type UsersQuery } from "../../../lib/hooks";
import { DataTable } from "../../../components/ui/DataTable";
import { Pagination } from "../../../components/ui/Pagination";
import { FilterBar, FilterSelect } from "../../../components/ui/FilterBar";
import { Badge } from "../../../components/ui/Badge";
import { formatDate } from "../../../lib/utils";
import type { UserListItem } from "../../../lib/types";

const columns = [
  {
    key: "name",
    header: "Name",
    render: (row: UserListItem) => (
      <span className="font-medium text-text-primary">
        {row.firstName} {row.lastName}
      </span>
    ),
  },
  { key: "email", header: "Email" },
  { key: "phone", header: "Phone" },
  { key: "accountNumber", header: "Account #" },
  {
    key: "kycTier",
    header: "KYC",
    render: (row: UserListItem) => (
      <Badge variant={row.kycTier >= 2 ? "success" : row.kycTier >= 1 ? "warning" : "neutral"}>
        Tier {row.kycTier}
      </Badge>
    ),
  },
  {
    key: "isFrozen",
    header: "Status",
    render: (row: UserListItem) =>
      row.isFrozen ? (
        <Badge variant="error">Frozen</Badge>
      ) : (
        <Badge variant="success">Active</Badge>
      ),
  },
  {
    key: "createdAt",
    header: "Joined",
    render: (row: UserListItem) => (
      <span className="text-text-secondary">{formatDate(row.createdAt)}</span>
    ),
  },
];

export default function UsersPage() {
  const router = useRouter();
  const [query, setQuery] = useState<UsersQuery>({ page: 1, limit: 25 });
  const { data, isLoading } = useUsers(query);

  const update = (patch: Partial<UsersQuery>) =>
    setQuery((prev) => ({ ...prev, ...patch, page: patch.page ?? 1 }));

  return (
    <div>
      <h1 className="page-header">Users</h1>
      <p className="page-subheader">Manage user accounts and KYC status.</p>

      <div className="mt-6">
        <FilterBar
          searchPlaceholder="Search by email, phone, account…"
          searchValue={query.q ?? ""}
          onSearchChange={(q) => update({ q })}
        >
          <FilterSelect
            label="KYC"
            value={query.kycTier?.toString() ?? ""}
            onChange={(v) =>
              update({ kycTier: v ? Number(v) : undefined })
            }
            options={[
              { label: "All tiers", value: "" },
              { label: "Tier 0", value: "0" },
              { label: "Tier 1", value: "1" },
              { label: "Tier 2", value: "2" },
            ]}
          />
          <FilterSelect
            label="Status"
            value={query.isFrozen?.toString() ?? ""}
            onChange={(v) =>
              update({
                isFrozen: v === "" ? undefined : v === "true",
              })
            }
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
          emptyMessage="No users match your filters."
          onRowClick={(row) => router.push(`/users/${row.id}`)}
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
