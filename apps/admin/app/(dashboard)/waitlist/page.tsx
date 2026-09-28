"use client";

import { useState } from "react";
import { useWaitlist, type WaitlistQuery } from "../../../lib/hooks";
import { apiFetch } from "../../../lib/api";
import { useAdminAuth } from "../../../context/AdminAuthContext";
import { useToast } from "../../../context/ToastContext";
import { DataTable, type Column } from "../../../components/ui/DataTable";
import { Pagination } from "../../../components/ui/Pagination";
import { FilterBar } from "../../../components/ui/FilterBar";
import { Badge } from "../../../components/ui/Badge";
import { formatDate } from "../../../lib/utils";
import { useListState } from "../../../lib/use-list-state";
import { Download } from "lucide-react";
import type { WaitlistEntry } from "../../../lib/types";

const DEFAULTS = {
  page: "1",
  limit: "25",
  q: "",
  isEligibleForBonus: "",
};

export default function WaitlistPage() {
  const { toast } = useToast();
  const { accessToken } = useAdminAuth();
  const { state, setParam, reset } = useListState(DEFAULTS);
  const { data, isLoading, isFetching, error, refetch } = useWaitlist(
    toQuery(state),
  );
  const [exporting, setExporting] = useState(false);

  const hasFilters = state.q !== "" || state.isEligibleForBonus !== "";

  const handleExport = async () => {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      if (state.q) params.set("q", state.q);
      if (state.isEligibleForBonus !== "") {
        params.set("isEligibleForBonus", state.isEligibleForBonus);
      }

      // The access token must be passed explicitly. This call was made
      // without one, so the export always returned 401 and the UI reported
      // only a generic "Export failed".
      const res = await apiFetch(
        `/api/v1/admin/waitlist/export?${params.toString()}`,
        {},
        accessToken,
      );

      if (!res.ok) {
        const body = (await res.json().catch(() => null)) as {
          message?: string;
        } | null;
        toast(body?.message ?? `Export failed (${res.status})`, "error");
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

  const columns: Column<WaitlistEntry>[] = [
    {
      key: "email",
      header: "Email",
      render: (row) => (
        <span className="font-medium text-text-primary">{row.email}</span>
      ),
    },
    {
      key: "isEligibleForBonus",
      header: "Bonus Eligible",
      render: (row) =>
        row.isEligibleForBonus ? (
          <Badge variant="success">Yes</Badge>
        ) : (
          <Badge variant="neutral">No</Badge>
        ),
    },
    {
      key: "createdAt",
      header: "Joined",
      render: (row) => (
        <span className="text-text-secondary">{formatDate(row.createdAt)}</span>
      ),
    },
  ];

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="page-header">Waitlist</h1>
          <p className="page-subheader">
            Pre-launch waitlist entries and bonus eligibility.
          </p>
        </div>
        <button
          type="button"
          onClick={handleExport}
          disabled={exporting}
          className="btn-primary self-start"
        >
          <Download size={16} aria-hidden="true" />
          {exporting ? "Exporting…" : "Export CSV"}
        </button>
      </div>

      <div className="mt-6">
        <FilterBar
          searchPlaceholder="Search by email…"
          searchValue={state.q}
          onSearchChange={(q) => setParam("q", q)}
          hasActiveFilters={hasFilters}
          onClear={reset}
        />
      </div>

      <div className="mt-4">
        <DataTable
          columns={columns}
          data={data?.entries ?? []}
          loading={isLoading}
          error={errorMessage(error)}
          onRetry={() => void refetch()}
          retrying={isFetching}
          emptyMessage="No waitlist entries match these filters."
          filtered={hasFilters}
          rowKey={(row) => row.id}
          mobileCard={(row) => (
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate font-medium text-text-primary">
                  {row.email}
                </p>
                <p className="text-xs text-text-secondary">
                  Joined {formatDate(row.createdAt)}
                </p>
              </div>
              {row.isEligibleForBonus ? (
                <Badge variant="success">Eligible</Badge>
              ) : (
                <Badge variant="neutral">Not eligible</Badge>
              )}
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

function toQuery(state: typeof DEFAULTS): WaitlistQuery {
  return {
    page: Number(state.page),
    limit: Number(state.limit),
    q: state.q || undefined,
    isEligibleForBonus:
      state.isEligibleForBonus === ""
        ? undefined
        : state.isEligibleForBonus === "true",
  };
}

function errorMessage(error: unknown): string | null {
  if (!error) return null;
  return error instanceof Error
    ? error.message
    : "Could not load the waitlist.";
}
