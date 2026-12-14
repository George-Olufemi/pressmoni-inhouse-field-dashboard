"use client";

import React, { useState, useMemo } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  ArrowUpRight,
  ArrowDownLeft,
  Info,
  Calendar,
  CreditCard,
  Loader2,
  X,
  Wallet,
  AlertTriangle,
} from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "@/components/ui/toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

import {
  getCommissionAggregate,
  getAllCommissions,
  getTotalWithdrawnAmount,
  withdrawCommission,
} from "@/collection/commission";

// --- Types ---

type CommissionRecord = {
  id: string;
  commission: string;
  description: string | null;
  amountWithdrawn: string | null;
  fieldAgentId: string;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
};

type CommissionsResponse = {
  success: boolean;
  message: string;
  data: CommissionRecord[];
  pagination: {
    totalItems: number;
    totalPages: number;
    currentPage: number;
    pageSize: number;
    hasNextPage: boolean;
    hasPreviousPage: boolean;
  };
};

type AggregateResponse = {
  success: boolean;
  message: string;
  data: {
    totalCommission: number;
  };
};

type WithdrawalsResponse = {
  success: boolean;
  message: string;
  data: {
    totalWithdrawn: number;
    withdrawals: any[];
  };
};

type HistoryFilter = "All" | "Earned" | "Withdrawn";

// --- Helpers ---

const formatCurrency = (amount: number | string) => {
  const num = typeof amount === "string" ? parseFloat(amount) : amount;
  if (isNaN(num)) return "₦0";
  return new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency: "NGN",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(num);
};

const formatDate = (iso: string) => {
  if (!iso) return "—";
  const d = new Date(iso);
  return d.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "numeric",
  });
};

// --- Component ---

const CommissonTemplate = () => {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<HistoryFilter>("All");
  const [withdrawOpen, setWithdrawOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [accountNumber, setAccountNumber] = useState("");

  // --- Queries ---

  const { data: aggregateData, isLoading: isLoadingAggregate } = useQuery<
    AggregateResponse,
    Error
  >({
    queryKey: ["commissionAggregate"],
    queryFn: getCommissionAggregate,
  });

  const { data: commissionsData, isLoading: isLoadingCommissions } = useQuery<
    CommissionsResponse,
    Error
  >({
    queryKey: ["commissions"],
    queryFn: getAllCommissions,
  });

  const { data: withdrawalsData, isLoading: isLoadingWithdrawals } = useQuery<
    WithdrawalsResponse,
    Error
  >({
    queryKey: ["commissionWithdrawals"],
    queryFn: getTotalWithdrawnAmount,
  });

  // --- Mutation ---

  const withdrawMutation = useMutation({
    mutationFn: () => withdrawCommission(withdrawAmount, accountNumber),
    onSuccess: () => {
      toast.add({
        title: "Withdrawal successful",
        description: "Your commission has been sent to your wallet.",
      });
      setWithdrawOpen(false);
      setWithdrawAmount("");
      setAccountNumber("");
      queryClient.invalidateQueries({ queryKey: ["commissionAggregate"] });
      queryClient.invalidateQueries({ queryKey: ["commissions"] });
      queryClient.invalidateQueries({ queryKey: ["commissionWithdrawals"] });
    },
    onError: (err: Error) => {
      toast.add({
        title: "Withdrawal failed",
        description: err.message,
      });
    },
  });

  const totalCommission = aggregateData?.data?.totalCommission ?? 0;
  const totalWithdrawn = withdrawalsData?.data?.totalWithdrawn ?? 0;
  const commissions = commissionsData?.data ?? [];

  const filteredCommissions = useMemo(() => {
    return commissions.filter((item) => {
      if (filter === "All") return true;
      if (filter === "Earned") {
        const hasCommission = parseFloat(item.commission) > 0;
        const notWithdrawn =
          !item.amountWithdrawn || parseFloat(item.amountWithdrawn) === 0;
        return hasCommission && notWithdrawn;
      }
      if (filter === "Withdrawn") {
        return !!item.amountWithdrawn && parseFloat(item.amountWithdrawn) > 0;
      }
      return true;
    });
  }, [commissions, filter]);

  const openWithdrawModal = () => {
    setWithdrawAmount(totalCommission > 0 ? String(totalCommission) : "");
    setWithdrawOpen(true);
  };

  const handleMax = () => {
    if (totalCommission > 0) setWithdrawAmount(String(totalCommission));
  };

  if (isLoadingAggregate || isLoadingCommissions || isLoadingWithdrawals) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading commissions…
      </div>
    );
  }

  return (
    <div className="w-full space-y-5">
      <section className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Commissions
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            You earn ₦500 for every member you register once matched.
            Withdrawals go only to your PressMoni wallet.
          </p>
        </div>
        <Button onClick={openWithdrawModal}>Withdraw to wallet</Button>
      </section>

      <div className="flex flex-col gap-3 rounded-xl bg-[#eef4f6] px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <Info size={18} className="mt-0.5 shrink-0 text-[#003338]" />
          <div>
            <p className="text-sm font-semibold text-slate-900">
              1 of 2 withdrawals left for December
            </p>
            <p className="mt-0.5 text-xs text-slate-600">
              You can withdraw twice a month. Withdraw your full balance to make
              the most of it.
            </p>
          </div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 text-xs font-medium text-slate-600">
          <Calendar size={14} className="text-slate-500" />
          Resets 1 Jan
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {formatCurrency(totalCommission)}
            </h2>
            <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-[#dcfce7] text-[#16a34a]">
              <CreditCard size={16} strokeWidth={2.5} />
            </span>
          </div>
          <div className="mt-6">
            <p className="text-sm font-semibold text-slate-900">
              Available to withdraw
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {commissions.length} commission
              {commissions.length !== 1 ? "s" : ""} recorded
            </p>
          </div>
        </div>

        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {formatCurrency(totalWithdrawn)}
            </h2>
            <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-slate-100 text-slate-700">
              <ArrowUpRight size={16} strokeWidth={2.5} />
            </span>
          </div>
          <div className="mt-6">
            <p className="text-sm font-semibold text-slate-900">
              Total withdrawn
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {withdrawalsData?.data?.withdrawals?.length || 0} withdrawal
              {(withdrawalsData?.data?.withdrawals?.length || 0) !== 1
                ? "s"
                : ""}{" "}
              made
            </p>
          </div>
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-base font-bold text-slate-900">History</h2>
          <div className="flex items-center gap-2">
            {(["All", "Earned", "Withdrawn"] as HistoryFilter[]).map((f) => {
              const active = filter === f;
              return (
                <button
                  key={f}
                  onClick={() => setFilter(f)}
                  className={`cursor-pointer rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-[#003338] text-white"
                      : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {f}
                </button>
              );
            })}
          </div>
        </div>

        <div className="hidden grid-cols-[1fr_160px_120px] items-center bg-slate-50/70 px-5 py-3 text-[10px] font-bold uppercase tracking-wider text-slate-500 md:grid">
          <span>Activity</span>
          <span>Date</span>
          <span className="text-right">Amount</span>
        </div>

        {filteredCommissions.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No commission records found.
          </div>
        ) : (
          <>
            {/* Desktop Rows */}
            <div className="hidden divide-y divide-slate-100 md:block">
              {filteredCommissions.map((item) => {
                const isWithdrawal =
                  !!item.amountWithdrawn &&
                  parseFloat(item.amountWithdrawn) > 0;
                const amountValue = isWithdrawal
                  ? `-${formatCurrency(item.amountWithdrawn!)}`
                  : `+${formatCurrency(item.commission)}`;
                const title = isWithdrawal
                  ? "Withdrawal to PressMoni wallet"
                  : item.description || "Commission earned";

                return (
                  <div
                    key={item.id}
                    className="grid grid-cols-[1fr_160px_120px] items-center px-5 py-3.5 transition-colors hover:bg-slate-50/40"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${
                          isWithdrawal
                            ? "bg-slate-100 text-slate-700"
                            : "bg-lime-100 text-lime-700"
                        }`}
                      >
                        {isWithdrawal ? (
                          <ArrowUpRight size={15} strokeWidth={2.2} />
                        ) : (
                          <ArrowDownLeft size={15} strokeWidth={2.2} />
                        )}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-900">
                          {title}
                        </p>
                        <p className="truncate text-xs text-slate-500">
                          ID: {item.id}
                        </p>
                      </div>
                    </div>
                    <div className="text-xs text-slate-600">
                      {formatDate(item.createdAt)}
                    </div>
                    <div
                      className={`text-right text-sm font-bold tabular-nums ${
                        isWithdrawal ? "text-slate-900" : "text-[#16a34a]"
                      }`}
                    >
                      {amountValue}
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="divide-y divide-slate-100 md:hidden">
              {filteredCommissions.map((item) => {
                const isWithdrawal =
                  !!item.amountWithdrawn &&
                  parseFloat(item.amountWithdrawn) > 0;
                const amountValue = isWithdrawal
                  ? `-${formatCurrency(item.amountWithdrawn!)}`
                  : `+${formatCurrency(item.commission)}`;
                const title = isWithdrawal
                  ? "Withdrawal to PressMoni wallet"
                  : item.description || "Commission earned";

                return (
                  <div key={item.id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className={`grid h-8 w-8 shrink-0 place-items-center rounded-full ${
                            isWithdrawal
                              ? "bg-slate-100 text-slate-700"
                              : "bg-lime-100 text-lime-700"
                          }`}
                        >
                          {isWithdrawal ? (
                            <ArrowUpRight size={15} strokeWidth={2.2} />
                          ) : (
                            <ArrowDownLeft size={15} strokeWidth={2.2} />
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-slate-900">
                            {title}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5 truncate">
                            ID: {item.id}
                          </p>
                        </div>
                      </div>
                      <div
                        className={`shrink-0 text-sm font-bold tabular-nums ${
                          isWithdrawal ? "text-slate-900" : "text-[#16a34a]"
                        }`}
                      >
                        {amountValue}
                      </div>
                    </div>
                    <div className="pl-11 text-xs text-slate-500">
                      {formatDate(item.createdAt)}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      <Dialog open={withdrawOpen} onOpenChange={setWithdrawOpen}>
        <DialogContent className="sm:max-w-115 p-0 overflow-hidden border-0 rounded-[24px] bg-white">
          <DialogHeader className="px-7 pt-7 pb-2 flex flex-row items-center justify-between">
            <DialogTitle className="text-[22px] font-extrabold tracking-tight text-slate-900">
              Withdraw commission
            </DialogTitle>
            {/* <button
              onClick={() => setWithdrawOpen(false)}
              className="rounded-full h-9 w-9 flex items-center justify-center bg-slate-100 text-slate-600 hover:bg-slate-200 transition"
              aria-label="Close"
            >
              <X size={18} />
            </button> */}
          </DialogHeader>

          <div className="px-7 pb-7 pt-2 space-y-5">
            {/* Amount Section */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">
                Amount
              </label>
              <div className="relative flex items-center rounded-xl border-2 border-[#003338] bg-white px-4 py-3.5 focus-within:ring-2 focus-within:ring-[#003338]/15">
                <span className="text-2xl font-extrabold text-slate-900 mr-1">
                  ₦
                </span>
                <input
                  type="number"
                  value={withdrawAmount}
                  onChange={(e) => setWithdrawAmount(e.target.value)}
                  placeholder="0"
                  className="w-full bg-transparent text-2xl font-extrabold text-slate-900 outline-none [appearance:textfield] [&::-webkit-outer-spin-button]:appearance-none [&::-webkit-inner-spin-button]:appearance-none"
                />
                <button
                  type="button"
                  onClick={handleMax}
                  className="ml-2 shrink-0 rounded-full bg-[#dcfce7] px-3 py-1 text-xs font-bold text-[#15803d] hover:bg-[#bbf7d0] transition"
                >
                  Max
                </button>
              </div>
              <p className="text-xs text-slate-500">
                Available: {formatCurrency(totalCommission)}
              </p>
            </div>

            {/* To / PressMoni Wallet Section */}
            <div className="space-y-2">
              <label className="text-xs font-semibold text-slate-700">To</label>
              <div className="rounded-xl bg-[#f4f6f6] p-3.5 space-y-3">
                <div className="flex items-center gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[#28E928] text-[#003338]">
                    <Wallet size={18} strokeWidth={2.5} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-slate-900">
                      PressMoni wallet
                    </p>
                    <p className="text-xs text-slate-500">
                      Enter your PressMoni account number
                    </p>
                  </div>
                </div>
                <div>
                  <Input
                    type="text"
                    inputMode="numeric"
                    placeholder="Account number (e.g. 4123456789)"
                    value={accountNumber}
                    onChange={(e) => setAccountNumber(e.target.value)}
                    className="h-11 rounded-lg border-slate-200 bg-white text-sm font-medium text-slate-900"
                  />
                </div>
              </div>
            </div>

            {/* Info Note */}
            <div className="flex items-start gap-2.5 text-xs text-slate-500 leading-relaxed">
              <Info size={15} className="mt-0.5 shrink-0 text-slate-500" />
              <p>
                Commissions can only go to your own PressMoni wallet. It arrives
                almost instantaneously.
              </p>
            </div>

            {/* Amber Warning Banner */}
            {/* <div className="flex items-start gap-3 rounded-xl bg-[#fef3c7]/70 px-4 py-3.5 text-[#854d0e]">
              <AlertTriangle size={18} className="mt-0.5 shrink-0 text-[#a16207]" />
              <div>
                <p className="text-sm font-bold text-[#854d0e]">
                  This is your last withdrawal for December
                </p>
                <p className="mt-0.5 text-xs text-[#a16207]">
                  You can withdraw twice a month. Next one from 1 January.
                </p>
              </div>
            </div> */}

            <Button
              className="w-full h-13 rounded-full font-bold text-base transition disabled:opacity-50"
              disabled={
                !withdrawAmount ||
                Number(withdrawAmount) <= 0 ||
                !accountNumber.trim() ||
                withdrawMutation.isPending
              }
              onClick={() => withdrawMutation.mutate()}
            >
              {withdrawMutation.isPending ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                `Withdraw ${
                  withdrawAmount ? formatCurrency(withdrawAmount) : ""
                }`
              )}
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default CommissonTemplate;
