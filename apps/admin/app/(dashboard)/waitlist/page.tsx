"use client";

import { useState } from "react";
import { useWaitlist, type WaitlistQuery } from "../../../lib/hooks";
import { apiFetch } from "../../../lib/api";
import { useToast } from "../../../context/ToastContext";
import { DataTable } from "../../../components/ui/DataTable";
import { Pagination } from "../../../components/ui/Pagination";
import { FilterBar } from "../../../components/ui/FilterBar";
import { Badge } from "../../../components/ui/Badge";
import { formatDate } from "../../../lib/utils";
import { Download } from "lucide-react";
import type { WaitlistEntry } from "../../../lib/types";

const columns = [
  { key: "email", header: "Email" },
  {
    key: "isEligibleForBonus",
    header: "Bonus Eligible",
    render: (row: WaitlistEntry) =>
      row.isEligibleForBonus ? (
        <Badge variant="success">Yes</Badge>
      ) : (
        <Badge variant="neutral">No</Badge>
      ),
  },
  {
    key: "createdAt",
    header: "Joined",
    render: (row: WaitlistEntry) => (
      <span className="text-text-secondary">{formatDate(row.createdAt)}</span>
    ),
  },
];

export default function WaitlistPage() {
  const { toast } = useToast();
  const [query, setQuery] = useState<WaitlistQuery>({ page: 1, limit: 25 });
  const { data, isLoading } = useWaitlist(query);
  const [exporting, setExporting] = useState(false);

  const update = (patch: Partial<WaitlistQuery>) =>
    setQuery((prev) => ({ ...prev, ...patch, page: patch.page ?? 1 }));

  const handleExport = async () => {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      if (query.q) params.set("q", query.q);
      if (query.isEligibleForBonus !== undefined)
        params.set("isEligibleForBonus", String(query.isEligibleForBonus));

      const res = await apiFetch(
        `/api/v1/admin/waitlist/export?${params.toString()}`,
      );

      if (!res.ok) {
        toast("Export failed", "error");
        return;
      }

      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `waitlist_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast("Export downloaded", "success");
    } catch {
      toast("Export failed", "error");
    } finally {
      setExporting(false);
    }
  };

  return (
    <div>
      <div className="flex items-start justify-between">
        <div>
          <h1 className="page-header">Waitlist</h1>
          <p className="page-subheader">Pre-launch waitlist entries and bonus eligibility.</p>
        </div>
        <button
          onClick={handleExport}
          disabled={exporting}
          className="btn-primary gap-2"
        >
          <Download size={16} />
          {exporting ? "Exporting…" : "Export CSV"}
        </button>
      </div>

      <div className="mt-6">
        <FilterBar
          searchPlaceholder="Search by email…"
          searchValue={query.q ?? ""}
          onSearchChange={(q) => update({ q })}
        />
      </div>

      <div className="mt-4">
        <DataTable
          columns={columns}
          data={data?.entries ?? []}
          loading={isLoading}
          emptyMessage="No waitlist entries found."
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
