"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { WalletHeader } from "../../UI/Header";
import { RequireKyc } from "../../UI/RequireKyc";
import { useAuth } from "../../../../../context/AuthContext";
import { useWallet } from "../../../../../hooks/useWallet";
import { useToast } from "../../../../../context/ToastContext";
import { ArrowLeft, Loader2, Search, CheckCircle, Copy } from "lucide-react";
import { useRouter } from "next/navigation";
import { ReasonChipPicker } from "../../../../../components/UI/ReasonChipPicker";
import { getReasonLabel } from "@repo/ui/transfer-reasons";

type Step = "select-bank" | "verify-account" | "transfer" | "success";

interface Bank {
  bankCode: string;
  bankName: string;
}

interface RecentRecipient {
  bankCode: string;
  bankName: string;
  accountNumber: string;
  accountName: string;
  lastSentAt: string;
}

const calculateFee = (amount: number): number => {
  if (amount <= 0) return 0;
  if (amount <= 10000) return 0;
  if (amount <= 50000) return amount * 0.01;
  if (amount <= 200000) return amount * 0.0075;
  return amount * 0.005;
};

const getFeePercentage = (amount: number): string => {
  if (amount <= 0) return "0%";
  if (amount <= 10000) return "0%";
  if (amount <= 50000) return "1%";
  if (amount <= 200000) return "0.75%";
  return "0.5%";
};

const formatTodayDate = (): string => {
  const now = new Date();
  const timeStr = now.toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  });
  return `Today, ${timeStr}`;
};

const Page = () => {
  const API_BASE = process.env.NEXT_PUBLIC_BACKEND_URL;
  const { accessToken } = useAuth();
  const { refetch } = useWallet(accessToken);
  const { toast } = useToast();
  const router = useRouter();

  const [step, setStep] = useState<Step>("select-bank");
  const [banks, setBanks] = useState<Bank[]>([]);
  const [banksLoading, setBanksLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBank, setSelectedBank] = useState<Bank | null>(null);
  const [accountNumber, setAccountNumber] = useState("");
  const [verifiedName, setVerifiedName] = useState("");
  const [verifiedBankName, setVerifiedBankName] = useState("");
  const [verifyError, setVerifyError] = useState("");
  const [amount, setAmount] = useState("");
  const [pin, setPin] = useState("");
  const [reasonId, setReasonId] = useState("");
  const [note, setNote] = useState("");
  const [recentReasonIds, setRecentReasonIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [transferRef, setTransferRef] = useState("");
  const [transferFee, setTransferFee] = useState(0);
  const [totalDeduction, setTotalDeduction] = useState(0);
  const [recentRecipients, setRecentRecipients] = useState<RecentRecipient[]>(
    [],
  );
  const [recentLoading, setRecentLoading] = useState(true);
  const verifyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!accessToken) return;
    setBanksLoading(true);
    fetch(`${API_BASE}/api/v1/transfers/bank/banks`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          setBanks(data.data);
        } else {
          toast(data.message || "Couldn't load banks", { type: "warning" });
        }
      })
      .catch(() => {
        toast("Couldn't load banks. Please try again.", { type: "warning" });
      })
      .finally(() => setBanksLoading(false));
  }, [accessToken, API_BASE, toast]);

  // Fetch user's recent reason IDs from past transfers
  const fetchRecentReasonIds = useCallback(async () => {
    if (!accessToken) return;
    try {
      const res = await fetch(`${API_BASE}/api/v1/transactions?page=1&type=sent`, {
        headers: { Authorization: `Bearer ${accessToken}` },
        credentials: "include",
      });
      const data = await res.json();
      if (data.success && Array.isArray(data.data?.transactions)) {
        // Extract reasonIds from recent transfers (most recent first)
        // Only take transfers that have reasonId (new format)
        const reasonIds: string[] = data.data.transactions
          .filter((tx: any) => tx.reasonId)
          .map((tx: any) => tx.reasonId as string);
        // Deduplicate while preserving order (most recent first)
        const uniqueReasonIds = [...new Set(reasonIds)];
        setRecentReasonIds(uniqueReasonIds.slice(0, 20)); // Keep more for filling gaps
      }
    } catch {
      // Silently fail - recent reasons are optional enhancement
    }
  }, [accessToken, API_BASE]);

  useEffect(() => {
    fetchRecentReasonIds();
  }, [fetchRecentReasonIds]);

  useEffect(() => {
    if (!accessToken) return;
    setRecentLoading(true);
    fetch(`${API_BASE}/api/v1/wallets/recent-recipients`, {
      headers: { Authorization: `Bearer ${accessToken}` },
      credentials: "include",
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.success && Array.isArray(data.data)) {
          setRecentRecipients(data.data);
        }
      })
      .catch(() => {})
      .finally(() => setRecentLoading(false));
  }, [accessToken, API_BASE]);

  useEffect(() => {
    if (accountNumber.length === 10 && selectedBank) {
      if (verifyTimeoutRef.current) clearTimeout(verifyTimeoutRef.current);
      setVerifying(true);
      setVerifiedName("");
      setVerifiedBankName("");
      setVerifyError("");

      verifyTimeoutRef.current = setTimeout(async () => {
        try {
          const res = await fetch(
            `${API_BASE}/api/v1/transfers/bank/verify-account?bankCode=${encodeURIComponent(selectedBank.bankCode)}&accountNumber=${encodeURIComponent(accountNumber)}`,
            {
              headers: { Authorization: `Bearer ${accessToken}` },
              credentials: "include",
            },
          );
          const data = await res.json();
          if (!res.ok || !data.success) {
            setVerifyError(
              data.message || "We couldn't verify this account.",
            );
            return;
          }
          const d = data.data || data;
          if (d.accountName) {
            setVerifiedName(d.accountName);
            setVerifiedBankName(d.bankName || "");
          } else {
            setVerifyError("We couldn't verify this account.");
          }
        } catch {
          setVerifyError("Network error. Please try again.");
        } finally {
          setVerifying(false);
        }
      }, 500);
    } else {
      setVerifiedName("");
      setVerifiedBankName("");
      setVerifyError("");
      if (verifyTimeoutRef.current) {
        clearTimeout(verifyTimeoutRef.current);
        verifyTimeoutRef.current = null;
      }
    }

    return () => {
      if (verifyTimeoutRef.current) {
        clearTimeout(verifyTimeoutRef.current);
      }
    };
  }, [accountNumber, selectedBank, accessToken, API_BASE]);

  const filteredBanks = banks.filter((b) =>
    b.bankName.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const handleRecentRecipientClick = (recipient: RecentRecipient) => {
    const bank = banks.find((b) => b.bankCode === recipient.bankCode);
    if (bank) {
      setSelectedBank(bank);
      setAccountNumber(recipient.accountNumber);
      setStep("verify-account");
    } else {
      toast("Bank not found for this recipient", { type: "warning" });
    }
  };

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!amount || Number(amount) <= 0) {
      toast("Enter a valid amount", { type: "warning" });
      return;
    }

    if (!pin || pin.length < 4) {
      toast("Enter your 4-digit transfer PIN", { type: "warning" });
      return;
    }

    if (!reasonId) {
      toast("Please select a reason for this transfer", { type: "warning" });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/api/v1/transfers/bank`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${accessToken}`,
        },
        credentials: "include",
        body: JSON.stringify({
          bankCode: selectedBank!.bankCode,
          accountNumber,
          accountName: verifiedName,
          amount: Number(amount),
          reasonId,
          note: note.trim(),
          pin,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        toast(data.message || "Transfer failed");
        return;
      }
      const d = data.data || data;
      setTransferRef(d.reference || "");
      setTransferFee(d.fee ?? 0);
      setTotalDeduction(d.totalDeduction ?? 0);
      refetch();
      setStep("success");
    } catch {
      toast("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setStep("select-bank");
    setSelectedBank(null);
    setAccountNumber("");
    setVerifiedName("");
    setVerifiedBankName("");
    setAmount("");
    setPin("");
    setReasonId("");
    setNote("");
    setTransferRef("");
    setTransferFee(0);
    setTotalDeduction(0);
  };

  const goToVerifyAccount = (bank: Bank) => {
    setSelectedBank(bank);
    setAccountNumber("");
    setVerifiedName("");
    setVerifiedBankName("");
    setVerifyError("");
    setStep("verify-account");
  };

  const numAmount = Number(amount) || 0;
  const fee = calculateFee(numAmount);
  const total = numAmount + fee;

  return (
    <>
      <WalletHeader />
      <RequireKyc>
      <main
        className="flex min-h-screen flex-col gap-4 py-4 min-[480px]:gap-6 sm:gap-8 sm:py-6 md:gap-10"
        style={{ backgroundColor: "#f8fafc" }}
      >
        <div className="px-4 text-center">
          <h1 className="text-xl font-extrabold text-slate-900 min-[480px]:text-2xl sm:text-3xl md:text-4xl">
            Send Money
          </h1>
          <p className="mt-1 text-xs text-slate-500 min-[480px]:text-sm sm:text-base">
            Transfer money to any bank account in Nigeria
          </p>
        </div>

        <div className="flex justify-center px-3 min-[480px]:px-4 sm:px-6 md:px-8 lg:px-12">
          <div className="w-full max-w-5xl rounded-2xl border border-slate-200/70 bg-white p-4 shadow-[0_4px_24px_rgba(15,23,42,0.06)] max-[480px]:rounded-xl sm:p-6 md:p-8 lg:p-10">
            <h4 className="text-lg font-bold text-slate-900 min-[480px]:text-xl sm:text-2xl">
              Bank Transfer
            </h4>

            {step === "select-bank" && (
              <>
                {recentRecipients.length > 0 && (
                  <div className="mt-6">
                    <span className="text-xs font-semibold uppercase text-slate-500 tracking-wide">
                      Recent Recipients
                    </span>
                    {recentLoading ? (
                      <div className="flex items-center justify-center py-6">
                        <Loader2 className="h-5 w-5 animate-spin text-[#4f46e5]" />
                      </div>
                    ) : (
                      <div className="scrollbar-hide mt-3 flex gap-3 overflow-x-auto pb-2">
                        {recentRecipients.map((r) => (
                          <button
                            key={`${r.accountNumber}-${r.bankCode}`}
                            type="button"
                            onClick={() => handleRecentRecipientClick(r)}
                            className="flex shrink-0 flex-col items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 transition-all hover:border-[#4f46e5] hover:bg-white hover:shadow-sm active:scale-[0.98]"
                          >
                            <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#4f46e5] text-sm font-bold text-white">
                              {r.bankName.charAt(0)}
                            </div>
                            <span className="max-w-[80px] truncate text-[10px] font-semibold text-slate-700">
                              {r.bankName}
                            </span>
                            <span className="text-[10px] font-mono text-slate-400">
                              {r.accountNumber}
                            </span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="mt-6 flex flex-col gap-3">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search for a bank..."
                      className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-3 text-sm transition-all placeholder:text-slate-400 focus:border-[#4f46e5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4f46e5]/10 min-[480px]:text-base"
                    />
                  </div>

                  <div className="scrollbar-hide mt-2 flex max-h-80 flex-col gap-2 overflow-y-auto">
                    {banksLoading ? (
                      <div className="flex items-center justify-center py-10">
                        <Loader2 className="h-5 w-5 animate-spin text-[#4f46e5]" />
                      </div>
                    ) : filteredBanks.length === 0 ? (
                      <p className="py-8 text-center text-sm text-slate-400">
                        No banks found
                      </p>
                    ) : (
                      filteredBanks.map((bank) => (
                        <button
                          key={bank.bankCode}
                          type="button"
                          onClick={() => goToVerifyAccount(bank)}
                          className="flex items-center rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-left text-sm font-medium text-slate-900 transition-all hover:border-[#4f46e5] hover:bg-white hover:shadow-sm active:scale-[0.98] min-[480px]:text-base focus:outline-none focus:ring-2 focus:ring-[#4f46e5]/30 focus:ring-offset-2"
                        >
                          {bank.bankName}
                        </button>
                      ))
                    )}
                  </div>
                </div>
              </>
            )}

            {step === "verify-account" && selectedBank && (
              <>
                <div className="mt-6 flex items-center justify-between rounded-xl bg-slate-50 border border-slate-200 px-4 py-3">
                  <div>
                    <span className="text-xs font-semibold text-slate-500 uppercase">
                      Selected Bank
                    </span>
                    <p className="text-sm font-bold text-slate-900 min-[480px]:text-base">
                      {selectedBank.bankName}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setAccountNumber("");
                      setVerifiedName("");
                      setVerifiedBankName("");
                      setStep("select-bank");
                    }}
                    className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#4f46e5] hover:bg-slate-50 active:scale-[0.98] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#4f46e5]/30 focus:ring-offset-2"
                  >
                    Change
                  </button>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-6">
                  <div className="mx-auto flex w-full max-w-md flex-col gap-5">
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-semibold text-slate-700 min-[480px]:text-sm">
                        Account Number
                      </label>
                      <input
                        type="text"
                        inputMode="numeric"
                        maxLength={10}
                        value={accountNumber}
                        onChange={(e) =>
                          setAccountNumber(e.target.value.replace(/\D/g, ""))
                        }
                        placeholder="Enter 10-digit account number"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 transition-all focus:border-[#4f46e5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4f46e5]/10 min-[480px]:text-base"
                      />
                    </div>

                    {verifying && (
                      <div className="flex items-center justify-center gap-2 rounded-xl bg-slate-50 border border-slate-200 px-4 py-3 text-sm text-slate-600">
                        <Loader2 className="h-4 w-4 animate-spin" />
                        Verifying account...
                      </div>
                    )}

                    {verifyError && !verifying && (
                      <div className="rounded-xl bg-rose-50 border-2 border-rose-300 px-4 py-3">
                        <span className="block text-xs font-semibold text-rose-600 tracking-wide uppercase">
                          Couldn't verify account
                        </span>
                        <h5 className="mt-1 text-sm font-semibold text-slate-700">
                          {verifyError}
                        </h5>
                      </div>
                    )}

                    {verifiedName && !verifying && (
                      <div className="rounded-xl bg-[#eff6ff] border-2 border-[#3b82f6] px-4 py-3">
                        <span className="block text-xs font-semibold text-[#4f46e5] tracking-wide uppercase">
                          Verified Account
                        </span>
                        <h5 className="mt-1 text-base font-bold text-slate-900 min-[480px]:text-lg">
                          {verifiedName}
                        </h5>
                        <p className="text-xs font-medium text-slate-500">
                          {verifiedBankName || selectedBank.bankName}
                        </p>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={!verifiedName || verifying}
                      onClick={() => setStep("transfer")}
                      className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#4f46e5] py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/10 hover:bg-[#4338ca] active:scale-[0.98] transition-all duration-200 min-[480px]:text-base disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#4f46e5]/30 focus:ring-offset-2"
                    >
                      Confirm & Continue
                    </button>
                  </div>
                </div>
              </>
            )}

            {step === "transfer" && selectedBank && (
              <>
                <div className="mt-6 rounded-xl bg-[#eff6ff] border-2 border-[#3b82f6] px-4 py-3">
                  <span className="block text-xs font-semibold text-[#4f46e5] tracking-wide uppercase">
                    Sending to
                  </span>
                  <h5 className="mt-1 text-base font-bold text-slate-900 min-[480px]:text-lg">
                    {verifiedName}
                  </h5>
                  <p className="text-xs text-slate-500 font-medium min-[480px]:text-sm">
                    {selectedBank.bankName} - {accountNumber}
                  </p>
                </div>

                <div className="mt-6 border-t border-slate-100 pt-6">
                  <form
                    className="mx-auto flex w-full max-w-md flex-col gap-5"
                    onSubmit={handleTransfer}
                  >
                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-semibold text-slate-700 min-[480px]:text-sm">
                        Amount (NGN)
                      </label>
                      <div className="relative">
                        <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-semibold text-slate-500 min-[480px]:text-base">
                          ₦
                        </span>
                        <input
                          type="number"
                          min="1"
                          step="0.01"
                          value={amount}
                          onChange={(e) => setAmount(e.target.value)}
                          placeholder="0.00"
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-8 pr-4 py-3 text-sm transition-all placeholder:text-slate-400 focus:border-[#4f46e5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4f46e5]/10 min-[480px]:text-base"
                        />
                      </div>
                      {numAmount > 0 && (
                        <div className="space-y-1.5 pt-1 border-t border-slate-100">
                          <div className="flex items-center justify-between text-xs">
                            <span className="text-slate-500">Transfer Fee</span>
                            <span className="font-medium text-slate-700">
                              {fee === 0 ? (
                                <span className="text-emerald-600">Free</span>
                              ) : (
                                <>
                                  ₦{fee.toLocaleString(undefined, {
                                    minimumFractionDigits: 2,
                                    maximumFractionDigits: 2,
                                  })}
                                  <span className="text-slate-400 ml-1.5">
                                    ({getFeePercentage(numAmount)})
                                  </span>
                                </>
                              )}
                            </span>
                          </div>
                          <div className="flex items-center justify-between text-sm font-semibold text-slate-900">
                            <span>Total Deducted</span>
                            <span>₦{total.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}</span>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-semibold text-slate-700 min-[480px]:text-sm">
                        Reason
                      </label>
                      <ReasonChipPicker
                        value={reasonId}
                        onChange={setReasonId}
                        onNoteChange={setNote}
                        recentReasonIds={recentReasonIds}
                        disabled={loading}
                      />
                    </div>

                    <div className="flex flex-col gap-2">
                      <label className="text-xs font-semibold text-slate-700 min-[480px]:text-sm">
                        Transfer PIN
                      </label>
                      <input
                        type="password"
                        maxLength={4}
                        inputMode="numeric"
                        value={pin}
                        onChange={(e) =>
                          setPin(e.target.value.replace(/\D/g, ""))
                        }
                        placeholder="Enter your 4-digit PIN"
                        className="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm transition-all placeholder:text-slate-400 focus:border-[#4f46e5] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#4f46e5]/10 min-[480px]:text-base"
                      />
                    </div>

                    <div className="flex gap-3">
                      <button
                        type="button"
                        onClick={() => setStep("verify-account")}
                        className="flex items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 active:scale-[0.98] transition-all duration-200 min-[480px]:text-base focus:outline-none focus:ring-2 focus:ring-slate-400/30 focus:ring-offset-2"
                      >
                        <ArrowLeft className="h-4 w-4" />
                        Back
                      </button>
                      <button
                        type="submit"
                        disabled={
                          !amount ||
                          Number(amount) <= 0 ||
                          !reasonId ||
                          pin.length < 4 ||
                          loading
                        }
                        className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-[#4f46e5] py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/10 hover:bg-[#4338ca] active:scale-[0.98] transition-all duration-200 min-[480px]:text-base disabled:opacity-50 disabled:cursor-not-allowed focus:outline-none focus:ring-2 focus:ring-[#4f46e5]/30 focus:ring-offset-2"
                      >
                        {loading && (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        )}
                        {loading
                          ? "Processing..."
                          : `Send ₦${Number(amount || 0).toLocaleString()}`}
                      </button>
                    </div>
                  </form>
                </div>
              </>
            )}

            {step === "success" && (
              <div className="mt-8 flex flex-col items-center gap-4 py-8">
                <div className="animate-bounce">
                  <div className="flex h-16 w-16 items-center justify-center rounded-full bg-green-100">
                    <CheckCircle className="h-10 w-10 text-green-600" />
                  </div>
                </div>

                <h3 className="text-xl font-bold text-slate-900">
                  Transfer Successful!
                </h3>

                <div className="w-full max-w-md space-y-3 rounded-xl bg-slate-50 border border-slate-100 p-4">
                  <div>
                    <span className="text-xs font-semibold uppercase text-slate-500 tracking-wide">
                      Amount Sent
                    </span>
                    <p className="text-lg font-bold text-slate-900">
                      ₦{Number(amount).toLocaleString()}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold uppercase text-slate-500 tracking-wide">
                      Transfer Fee
                    </span>
                    <p className="text-sm font-semibold text-slate-700">
                      {transferFee === 0 ? (
                        <span className="text-emerald-600">Free</span>
                      ) : (
                        <>
                          ₦
                          {transferFee.toLocaleString(undefined, {
                            minimumFractionDigits: 2,
                            maximumFractionDigits: 2,
                          })}
                        </>
                      )}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold uppercase text-slate-500 tracking-wide">
                      Total Deducted
                    </span>
                    <p className="text-lg font-bold text-rose-600">
                      ₦
                      {totalDeduction.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold uppercase text-slate-500 tracking-wide">
                      Recipient
                    </span>
                    <p className="text-sm font-semibold text-slate-900">
                      {verifiedName}
                    </p>
                    <p className="text-xs text-slate-500">
                      {selectedBank?.bankName}
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold uppercase text-slate-500 tracking-wide">
                      Reference
                    </span>
                    <p
                      className="flex items-center gap-1 text-xs font-mono text-slate-600 cursor-pointer hover:text-[#4f46e5] transition-colors"
                      onClick={() => {
                        navigator.clipboard.writeText(transferRef);
                        toast("Copied!", { type: "success" });
                      }}
                    >
                      {transferRef}
                      <Copy className="inline h-3 w-3 shrink-0" />
                    </p>
                  </div>
                  <div>
                    <span className="text-xs font-semibold uppercase text-slate-500 tracking-wide">
                      Date & Time
                    </span>
                    <p className="text-sm text-slate-700">
                      {formatTodayDate()}
                    </p>
                  </div>
                  {reasonId && (
                    <div>
                      <span className="text-xs font-semibold uppercase text-slate-500 tracking-wide">
                        Reason
                      </span>
                      <p className="text-sm text-slate-700">
                        {getReasonLabel(reasonId) || reasonId}
                      </p>
                    </div>
                  )}
                  {note && (
                    <div>
                      <span className="text-xs font-semibold uppercase text-slate-500 tracking-wide">
                        Note
                      </span>
                      <p className="text-sm text-slate-700">{note}</p>
                    </div>
                  )}
                </div>

                <div className="mt-2 flex w-full max-w-md gap-3">
                  <button
                    type="button"
                    onClick={resetForm}
                    className="flex-1 rounded-xl border border-slate-200 bg-white py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50 active:scale-[0.98] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-slate-400/30 focus:ring-offset-2"
                  >
                    Send Another
                  </button>
                  <button
                    type="button"
                    onClick={() => router.push("/wallet")}
                    className="flex-1 rounded-xl bg-[#4f46e5] py-3 text-sm font-semibold text-white shadow-md shadow-indigo-600/10 hover:bg-[#4338ca] active:scale-[0.98] transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#4f46e5]/30 focus:ring-offset-2"
                  >
                    Go to Home
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>
      </RequireKyc>
    </>
  );
};

export default Page;
