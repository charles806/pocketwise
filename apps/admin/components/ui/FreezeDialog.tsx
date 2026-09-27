"use client";

import { useState, useEffect, useRef } from "react";
import { X } from "lucide-react";

interface FreezeDialogProps {
  open: boolean;
  accountName: string;
  accountEmail: string;
  action: "freeze" | "unfreeze";
  loading?: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function FreezeDialog({
  open,
  accountName,
  accountEmail,
  action,
  loading,
  onConfirm,
  onClose,
}: FreezeDialogProps) {
  const [confirmText, setConfirmText] = useState("");
  const cancelRef = useRef<HTMLButtonElement>(null);
  const isFreeze = action === "freeze";
  const expected = isFreeze ? "FREEZE" : accountName;
  const canConfirm = confirmText === expected;

  useEffect(() => {
    if (open) {
      setConfirmText("");
      cancelRef.current?.focus();
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 animate-fade-in">
      <div
        className="absolute inset-0 bg-black/40"
        onClick={onClose}
      />
      <div
        className="relative bg-white rounded-2xl shadow-xl max-w-md w-full p-6 animate-zoom-in"
        role="alertdialog"
        aria-labelledby="freeze-dialog-title"
        aria-describedby="freeze-dialog-desc"
      >
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-slate-400 hover:text-slate-600 transition-colors"
        >
          <X size={18} />
        </button>

        <h2
          id="freeze-dialog-title"
          className="text-lg font-bold text-text-primary font-jakarta pr-8"
        >
          {isFreeze ? "Freeze" : "Unfreeze"} account?
        </h2>

        <div className="mt-3 p-3 rounded-lg bg-slate-50 border border-slate-100">
          <p className="text-sm font-semibold text-text-primary">
            {accountName}
          </p>
          <p className="text-xs text-text-secondary mt-0.5">{accountEmail}</p>
        </div>

        <p
          id="freeze-dialog-desc"
          className="mt-3 text-sm text-text-secondary leading-relaxed"
        >
          {isFreeze
            ? "This will immediately suspend all transactions. The account holder will lose access until unfrozen."
            : "This will restore full access to the account. The account holder will be able to transact immediately."}
        </p>

        {isFreeze && (
          <div className="mt-4">
            <label className="block text-sm font-medium text-text-primary mb-1.5">
              Type <span className="font-mono font-bold">FREEZE</span> to
              confirm
            </label>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="FREEZE"
              className="w-full px-4 py-2.5 rounded-lg border border-slate-200 bg-white text-sm text-text-primary placeholder:text-slate-400 focus:border-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-400/10 transition-all"
            />
          </div>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            ref={cancelRef}
            onClick={onClose}
            className="px-4 py-2 rounded-lg text-sm font-medium text-text-secondary hover:bg-slate-100 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={onConfirm}
            disabled={isFreeze ? !canConfirm : false}
            className={`px-4 py-2 rounded-lg text-sm font-semibold text-white transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
              isFreeze
                ? "bg-rose-500 hover:bg-rose-600"
                : "bg-primary hover:bg-primary-dark"
            }`}
          >
            {loading
              ? "Working…"
              : isFreeze
                ? "Freeze Account"
                : "Unfreeze Account"}
          </button>
        </div>
      </div>
    </div>
  );
}
