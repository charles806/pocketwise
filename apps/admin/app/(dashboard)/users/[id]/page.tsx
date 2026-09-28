"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  useUserDetail,
  useFreezeAccount,
  useUnfreezeAccount,
} from "../../../../lib/hooks";
import { useToast } from "../../../../context/ToastContext";
import { Badge } from "../../../../components/ui/Badge";
import { DataTable } from "../../../../components/ui/DataTable";
import { FreezeDialog } from "../../../../components/ui/FreezeDialog";
import { ConfirmDialog } from "../../../../components/ui/ConfirmDialog";
import { StatCard } from "../../../../components/ui/StatCard";
import { formatDate, formatDateTime, formatNaira } from "../../../../lib/utils";
import {
  ArrowLeft,
  Wallet,
  ShieldCheck,
  ArrowRightLeft,
  History,
  Snowflake,
  AlertTriangle,
} from "lucide-react";
import type {
  WalletBalance,
  KycRecord,
  TransactionListItem,
  AuditLogEntry,
  FreezeReason,
} from "../../../../lib/types";

type Tab = "wallets" | "kyc" | "transactions" | "audit";

const tabs: { key: Tab; label: string; icon: typeof Wallet }[] = [
  { key: "wallets", label: "Wallets", icon: Wallet },
  { key: "kyc", label: "KYC", icon: ShieldCheck },
  { key: "transactions", label: "Transactions", icon: ArrowRightLeft },
  { key: "audit", label: "Audit", icon: History },
];

const walletColors: Record<string, string> = {
  spend: "#4f46e5",
  savings: "#10b981",
  emergency: "#f43f5e",
  flex: "#f59e0b",
};

const walletLabels: Record<string, string> = {
  spend: "Spend",
  savings: "Savings",
  emergency: "Emergency",
  flex: "Flex",
};

export default function UserDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { toast } = useToast();
  const id = params.id as string;
  const { data, isLoading } = useUserDetail(id);
  const freezeMutation = useFreezeAccount();
  const unfreezeMutation = useUnfreezeAccount();

  const [activeTab, setActiveTab] = useState<Tab>("wallets");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [dialogAction, setDialogAction] = useState<"freeze" | "unfreeze">("freeze");

  if (isLoading) {
    return (
      <div className="flex items-center justify-center py-24">
        <div className="animate-spin h-6 w-6 border-2 border-primary border-t-transparent rounded-full" />
      </div>
    );
  }

  if (!data) {
    return (
      <div className="text-center py-24 text-text-secondary">
        User not found.
      </div>
    );
  }

  const { user, wallets, kycRecords, recentTransactions, auditLogs } = data;
  const isFrozen = user.isFrozen;

  const handleFreeze = ({
    freezeReason,
    freezeDescription,
  }: {
    freezeReason: FreezeReason;
    freezeDescription: string;
  }) => {
    freezeMutation.mutate(
      { userId: id, freezeReason, freezeDescription },
      {
        onSuccess: () => {
          toast("Account frozen successfully", "success");
          setDialogOpen(false);
        },
        onError: (err: Error) => {
          toast(err.message || "Failed to freeze account", "error");
        },
      },
    );
  };

  const handleUnfreeze = () => {
    unfreezeMutation.mutate(
      { userId: id },
      {
        onSuccess: () => {
          toast("Account unfrozen successfully", "success");
          setDialogOpen(false);
        },
        onError: (err: Error) => {
          toast(err.message || "Failed to unfreeze account", "error");
        },
      },
    );
  };

  const openDialog = (action: "freeze" | "unfreeze") => {
    setDialogAction(action);
    setDialogOpen(true);
  };

  const txColumns = [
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
      render: (row: TransactionListItem) => formatNaira(row.amount),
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
      key: "createdAt",
      header: "Date",
      render: (row: TransactionListItem) => formatDateTime(row.createdAt),
    },
  ];

  const auditColumns = [
    {
      key: "action",
      header: "Action",
      render: (row: AuditLogEntry) => (
        <Badge variant="info">{row.action.replace(/_/g, " ")}</Badge>
      ),
    },
    {
      key: "adminUser",
      header: "Admin",
      render: (row: AuditLogEntry) => (
        <span className="text-text-secondary">
          {row.adminUser.name}
        </span>
      ),
    },
    {
      key: "createdAt",
      header: "Date",
      render: (row: AuditLogEntry) => formatDateTime(row.createdAt),
    },
  ];

  return (
    <div>
      <button
        onClick={() => router.push("/users")}
        className="inline-flex items-center gap-1.5 text-sm text-text-secondary hover:text-primary transition-colors mb-4"
      >
        <ArrowLeft size={16} /> Back to users
      </button>

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h1 className="page-header">
            {user.firstName} {user.lastName}
          </h1>
          <p className="page-subheader">
            {user.email} · @{user.userName}
          </p>
        </div>
        <div className="flex items-center gap-3">
          {isFrozen ? (
            <Badge variant="error">Frozen</Badge>
          ) : (
            <Badge variant="success">Active</Badge>
          )}
          <button
            onClick={() => openDialog(isFrozen ? "unfreeze" : "freeze")}
            className={
              isFrozen
                ? "btn-primary"
                : "inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border border-rose-200 text-rose-600 hover:bg-rose-50 transition-colors"
            }
          >
            <Snowflake size={16} />
            {isFrozen ? "Unfreeze Account" : "Freeze Account"}
          </button>
        </div>
      </div>

      {/* Quick stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-6">
        <StatCard
          label="Account #"
          value={user.accountNumber || "—"}
        />
        <StatCard
          label="KYC Tier"
          value={`Tier ${user.kycTier}`}
        />
        <StatCard
          label="Joined"
          value={formatDate(user.createdAt)}
        />
        <StatCard
          label="Phone"
          value={user.phone || "—"}
        />
      </div>

      {/* Tabs */}
      <div className="flex gap-1 mt-8 border-b border-slate-200">
        {tabs.map(({ key, label, icon: Icon }) => (
          <button
            key={key}
            onClick={() => setActiveTab(key)}
            className={`flex items-center gap-2 px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
              activeTab === key
                ? "border-primary text-primary"
                : "border-transparent text-text-secondary hover:text-text-primary"
            }`}
          >
            <Icon size={16} />
            {label}
          </button>
        ))}
      </div>

      {/* Tab content */}
      <div className="mt-6">
        {activeTab === "wallets" && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {wallets.map((w: WalletBalance) => (
              <div
                key={w.type}
                className="bg-white rounded-xl border border-slate-200 shadow-[var(--shadow-card)] p-5"
              >
                <div className="flex items-center gap-2 mb-3">
                  <div
                    className="w-3 h-3 rounded-full"
                    style={{ backgroundColor: walletColors[w.type] ?? "#94a3b8" }}
                  />
                  <span className="text-sm font-semibold text-text-primary">
                    {walletLabels[w.type] ?? w.type}
                  </span>
                </div>
                <p className="text-xl font-bold text-text-primary font-jakarta">
                  {formatNaira(w.balance)}
                </p>
              </div>
            ))}
          </div>
        )}

        {activeTab === "kyc" && (
          <div>
            {kycRecords.length === 0 ? (
              <p className="text-sm text-text-secondary py-8 text-center">
                No KYC records found.
              </p>
            ) : (
              <div className="space-y-3">
                {kycRecords.map((r: KycRecord, i: number) => (
                  <div
                    key={i}
                    className="bg-white rounded-xl border border-slate-200 shadow-[var(--shadow-card)] p-5 flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-semibold text-text-primary">
                        Tier {r.tier}
                      </p>
                      <p className="text-xs text-text-secondary mt-1">
                        Submitted {formatDate(r.createdAt)}
                      </p>
                    </div>
                    <Badge variant={r.verifiedAt ? "success" : "warning"}>
                      {r.verifiedAt ? "Verified" : "Pending"}
                    </Badge>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === "transactions" && (
          <DataTable
            columns={txColumns}
            data={recentTransactions}
            emptyMessage="No recent transactions."
            rowKey={(row) => row.id}
          />
        )}

        {activeTab === "audit" && (
          <DataTable
            columns={auditColumns}
            data={auditLogs}
            emptyMessage="No audit history."
            rowKey={(row) => `${row.action}-${row.createdAt}`}
          />
        )}
      </div>

      {/* Danger zone */}
      <div className="mt-12 p-5 rounded-xl border border-rose-200 bg-rose-50/50">
        <div className="flex items-center gap-2 mb-1">
          <AlertTriangle size={16} className="text-rose-500" />
          <h3 className="text-sm font-bold text-rose-700">Danger zone</h3>
        </div>
        <p className="text-sm text-rose-600/80 mb-3">
          Freezing will immediately suspend all transactions for this account.
        </p>
        <button
          onClick={() => openDialog(isFrozen ? "unfreeze" : "freeze")}
          className={`text-sm font-semibold px-4 py-2 rounded-lg transition-colors ${
            isFrozen
              ? "bg-primary text-white hover:bg-primary-dark"
              : "bg-white border border-rose-300 text-rose-600 hover:bg-rose-50"
          }`}
        >
          {isFrozen ? "Unfreeze Account" : "Freeze Account"}
        </button>
      </div>

      {/*
        Freezing requires a reason and a typed confirmation; unfreezing is
        reversible and a single confirmation is proportionate. They are
        separate dialogs rather than one component with an `action` prop so
        each can carry only the fields that actually apply to it.
      */}
      <FreezeDialog
        open={dialogOpen && dialogAction === "freeze"}
        userName={`${user.firstName} ${user.lastName}`}
        busy={freezeMutation.isPending}
        onConfirm={handleFreeze}
        onClose={() => setDialogOpen(false)}
      />
      <ConfirmDialog
        open={dialogOpen && dialogAction === "unfreeze"}
        title="Unfreeze this account?"
        description={`${user.firstName} ${user.lastName} will be able to move money again.`}
        confirmLabel="Unfreeze account"
        loading={unfreezeMutation.isPending}
        onConfirm={handleUnfreeze}
        onClose={() => setDialogOpen(false)}
      />
    </div>
  );
}
