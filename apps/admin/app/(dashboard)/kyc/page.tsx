"use client";

import { useState } from "react";
import { useKycUsers, type KycQuery } from "../../../lib/hooks";
import { DataTable } from "../../../components/ui/DataTable";
import { Pagination } from "../../../components/ui/Pagination";
import { FilterBar, FilterSelect } from "../../../components/ui/FilterBar";
import { Badge } from "../../../components/ui/Badge";
import { formatDate } from "../../../lib/utils";
import type { KycUser } from "../../../lib/types";

const statusBadge: Record<string, { variant: "success" | "warning" | "neutral"; label: string }> = {
  verified: { variant: "success", label: "Verified" },
  submitted: { variant: "warning", label: "Submitted" },
  not_started: { variant: "neutral", label: "Not started" },
};

const columns = [
  {
    key: "name",
    header: "Name",
    render: (row: KycUser) => (
      <span className="font-medium text-text-primary">
        {row.firstName} {row.lastName}
      </span>
    ),
  },
  { key: "email", header: "Email" },
  {
    key: "kycTier",
    header: "Tier",
    render: (row: KycUser) => (
      <Badge variant={row.kycTier >= 2 ? "success" : row.kycTier >= 1 ? "warning" : "neutral"}>
        Tier {row.kycTier}
      </Badge>
    ),
  },
  {
    key: "kycStatus",
    header: "Status",
    render: (row: KycUser) => {
      const s = statusBadge[row.kycStatus] ?? { variant: "neutral" as const, label: "Unknown" };
      return <Badge variant={s.variant}>{s.label}</Badge>;
    },
  },
  {
    key: "records",
    header: "Records",
    render: (row: KycUser) => (
      <span className="text-text-secondary">{row.kycRecords.length}</span>
    ),
  },
  {
    key: "createdAt",
    header: "Joined",
    render: (row: KycUser) => (
      <span className="text-text-secondary">{formatDate(row.createdAt)}</span>
    ),
  },
];

export default function KycPage() {
  const [query, setQuery] = useState<KycQuery>({ page: 1, limit: 25 });
  const { data, isLoading } = useKycUsers(query);

  const update = (patch: Partial<KycQuery>) =>
    setQuery((prev) => ({ ...prev, ...patch, page: patch.page ?? 1 }));

  return (
    <div>
      <h1 className="page-header">KYC Verification</h1>
      <p className="page-subheader">
        Track user identity verification status.
      </p>

      <div className="mt-6">
        <FilterBar
          searchPlaceholder="Search by name, email, phone…"
          searchValue={query.q ?? ""}
          onSearchChange={(q) => update({ q })}
        >
          <FilterSelect
            label="Tier"
            value={query.tier?.toString() ?? ""}
            onChange={(v) => update({ tier: v ? Number(v) : undefined })}
            options={[
              { label: "All tiers", value: "" },
              { label: "Tier 0", value: "0" },
              { label: "Tier 1", value: "1" },
              { label: "Tier 2", value: "2" },
            ]}
          />
          <FilterSelect
            label="Status"
            value={query.status ?? ""}
            onChange={(v) => update({ status: v || undefined })}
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
          emptyMessage="No users match your filters."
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
