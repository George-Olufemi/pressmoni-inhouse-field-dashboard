"use client";

import React, { useMemo, useState } from "react";
import {
  CreditCard,
  Clock,
  Wallet,
  Users,
  Building2,
  ArrowRight,
  AlertCircle,
  X,
  User,
  Check,
  ChevronsUpDown,
  Loader2,
  Search,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";

import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { toast } from "@/components/ui/toast";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
} from "@/components/ui/drawer";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

import {
  getAllMembersPayment,
  getMemberPaymentById,
  updatePaymentStatus,
} from "@/collection/payments";
import { getAllMembers } from "@/collection/members";
import { getCommissionAggregate } from "@/collection/commission";

// --- Types ---

type PaymentRecord = {
  id: string;
  metadata: {
    reference: string;
    amount: number;
    currency: string;
    status: string;
    webhookReceivedAt: string;
    description?: string;
  };
};

type MemberRecord = {
  id: string;
  status: string;
  isPaymentReceived: boolean;
  personalInformation: {
    firstName: string;
    lastName: string;
    employerOrBusinessName?: string;
  };
  contactInformation: {
    phoneNumber?: string;
  };
};

type MemberOption = {
  id: string;
  name: string;
  phone: string;
  business: string;
  status: string;
};

// --- Helpers ---

const formatCurrency = (amount: number, currency = "NGN") =>
  new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    minimumFractionDigits: 0,
  }).format(amount);

const formatDate = (dateString?: string) => {
  if (!dateString) return "—";
  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "numeric",
  }).format(date);
};

const formatStatus = (status?: string) => {
  if (!status) return "—";
  if (status === "awaitingpayment") return "Awaiting payment";
  return status.charAt(0).toUpperCase() + status.slice(1);
};

// Members who can still be matched to a transfer.
// Adjust this rule if HQ wants a different definition.
const isMatchable = (m: MemberRecord) =>
  !m.isPaymentReceived && m.status !== "rejected";

// --- Small pieces ---

const StatCard = ({
  value,
  label,
  hint,
  icon,
  iconClass,
  loading,
  action,
}: {
  value: React.ReactNode;
  label: string;
  hint?: string;
  icon: React.ReactNode;
  iconClass: string;
  loading?: boolean;
  action?: React.ReactNode;
}) => (
  <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
    <div className="flex items-start justify-between">
      <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
        {loading ? (
          <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
        ) : (
          value
        )}
      </h2>
      <span
        className={cn(
          "grid h-10 w-10 place-items-center rounded-[12px]",
          iconClass,
        )}
      >
        {icon}
      </span>
    </div>
    <div className="mt-4">
      <p className="text-sm font-semibold text-slate-900">{label}</p>
      {action ??
        (hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>)}
    </div>
  </div>
);

const TransferIdentity = ({ payment }: { payment: PaymentRecord }) => (
  <div className="flex items-center gap-3">
    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
      <Building2 size={18} />
    </span>
    <div>
      <p className="font-bold text-slate-900">
        Transfer ID: {payment.id.slice(0, 8)}
      </p>
      <p className="text-xs text-slate-500">
        {formatStatus(payment.metadata.status)}
      </p>
    </div>
  </div>
);

// --- Component ---

const PaymentTemplate = () => {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [search, setSearch] = useState("");
  const [isMatchDialogOpen, setIsMatchDialogOpen] = useState(false);
  const [isDetailDrawerOpen, setIsDetailDrawerOpen] = useState(false);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(
    null,
  );
  const [isComboboxOpen, setIsComboboxOpen] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState("");

  // --- Queries ---

  const { data: commissionData, isLoading: isLoadingCommission } = useQuery({
    queryKey: ["commissionSummary"],
    queryFn: getCommissionAggregate,
  });

  const {
    data: paymentsData,
    isLoading: isLoadingPayments,
    isError: isPaymentsError,
  } = useQuery({
    queryKey: ["payments"],
    queryFn: getAllMembersPayment,
  });

  const { data: paymentDetailData, isLoading: isLoadingDetail } = useQuery({
    queryKey: ["paymentDetail", selectedPaymentId],
    queryFn: () => getMemberPaymentById(selectedPaymentId!),
    enabled: !!selectedPaymentId && isDetailDrawerOpen,
  });

  const { data: membersData, isLoading: isLoadingMembers } = useQuery({
    queryKey: ["members"],
    queryFn: getAllMembers,
  });

  // --- Derived data ---

  const payments: PaymentRecord[] = paymentsData?.data ?? [];

  // Response shape: { data: { members: MemberRecord[], pagination } }
  const members: MemberRecord[] = membersData?.data?.members ?? [];

  const memberOptions: MemberOption[] = useMemo(
    () =>
      members.filter(isMatchable).map((m) => ({
        id: m.id,
        name: `${m.personalInformation.firstName} ${m.personalInformation.lastName}`.trim(),
        phone: m.contactInformation?.phoneNumber || "",
        business: m.personalInformation.employerOrBusinessName || "",
        status: m.status,
      })),
    [members],
  );

  const filteredPayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return payments;
    return payments.filter(
      (p) =>
        p.id.toLowerCase().includes(q) ||
        p.metadata.reference?.toLowerCase().includes(q) ||
        String(p.metadata.amount).includes(q),
    );
  }, [payments, search]);

  const unmatchedTotal = useMemo(
    () => payments.reduce((sum, p) => sum + (p.metadata.amount || 0), 0),
    [payments],
  );

  const selectedPayment = payments.find((p) => p.id === selectedPaymentId);
  const selectedMember = memberOptions.find((m) => m.id === selectedMemberId);
  const detail: PaymentRecord | undefined =
    paymentDetailData?.data ?? selectedPayment;

  // --- Mutation ---

  const closeMatchDialog = () => {
    setIsMatchDialogOpen(false);
    setSelectedMemberId("");
    setIsComboboxOpen(false);
  };

  const updateStatusMutation = useMutation({
    mutationFn: ({
      memberId,
      paymentId,
    }: {
      memberId: string;
      paymentId: string;
    }) => updatePaymentStatus(memberId, paymentId),
    onSuccess: () => {
      toast.add({
        title: "Payment updated",
        description: "Member matched successfully.",
      });
      closeMatchDialog();
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["paymentDetail"] });
      queryClient.invalidateQueries({ queryKey: ["members"] });
      queryClient.invalidateQueries({ queryKey: ["commissionSummary"] });
    },
    onError: (error: Error) => {
      toast.add({ title: "Error", description: error.message });
    },
  });

  // --- Handlers ---

  const handleMatchClick = (id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setSelectedPaymentId(id);
    setIsMatchDialogOpen(true);
  };

  const handleRowClick = (id: string) => {
    setSelectedPaymentId(id);
    setIsDetailDrawerOpen(true);
  };

  const handleConfirmMatch = () => {
    if (!selectedMemberId || !selectedPaymentId) return;
    updateStatusMutation.mutate({
      memberId: selectedMemberId,
      paymentId: selectedPaymentId,
    });
  };

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Payments
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          New transfers into the collection account appear here.
        </p>
      </div>

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          loading={isLoadingCommission}
          value={formatCurrency(commissionData?.data?.totalCommission || 0)}
          label="Commission"
          icon={<CreditCard size={16} strokeWidth={2.5} />}
          iconClass="bg-emerald-100 text-emerald-600"
          action={
            <button
              onClick={() => router.push("/spaces/commission")}
              className="mt-1 flex cursor-pointer items-center gap-1 text-xs font-medium text-emerald-600 hover:underline"
            >
              Withdraw to wallet <ArrowRight size={12} />
            </button>
          }
        />
        <StatCard
          loading={isLoadingPayments}
          value={payments.length}
          label="Transfers to match"
          hint="Received, not yet linked to a member"
          icon={<Clock size={16} strokeWidth={2.5} />}
          iconClass="bg-amber-100 text-amber-500"
        />
        <StatCard
          loading={isLoadingPayments}
          value={formatCurrency(unmatchedTotal)}
          label="Unmatched amount"
          hint="Total of transfers waiting for you"
          icon={<Wallet size={16} strokeWidth={2.5} />}
          iconClass="bg-slate-100 text-slate-600"
        />
        <StatCard
          loading={isLoadingMembers}
          value={memberOptions.length}
          label="Members awaiting payment"
          hint="Available to match"
          icon={<Users size={16} strokeWidth={2.5} />}
          iconClass="bg-emerald-100 text-emerald-500"
        />
      </div>

      {/* Table container */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {/* Toolbar */}
        <div className="flex flex-col gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative w-full sm:max-w-xs">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <Input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, reference or amount"
              className="pl-9"
            />
          </div>
          <p className="text-sm text-slate-500">
            {filteredPayments.length} of {payments.length} transfer
            {payments.length === 1 ? "" : "s"}
          </p>
        </div>

        {/* States */}
        {isLoadingPayments ? (
          <div className="flex h-64 items-center justify-center text-slate-500">
            <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading
            payments...
          </div>
        ) : isPaymentsError ? (
          <div className="flex h-64 items-center justify-center text-sm text-slate-500">
            Could not load payments. Refresh the page to try again.
          </div>
        ) : filteredPayments.length === 0 ? (
          <div className="flex h-64 items-center justify-center text-sm text-slate-500">
            {search
              ? "No transfers match your search."
              : "No transfers to match right now."}
          </div>
        ) : (
          <>
            {/* Desktop table */}
            <div className="hidden overflow-x-auto md:block">
              <table className="w-full min-w-200 text-left text-sm">
                <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-6 py-4">Transfer</th>
                    <th className="px-6 py-4">Amount</th>
                    <th className="px-6 py-4">Received</th>
                    <th className="px-6 py-4">Reference</th>
                    <th className="px-6 py-4" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredPayments.map((payment) => (
                    <tr
                      key={payment.id}
                      onClick={() => handleRowClick(payment.id)}
                      className="cursor-pointer transition-colors hover:bg-slate-50/50"
                    >
                      <td className="px-6 py-4">
                        <TransferIdentity payment={payment} />
                      </td>
                      <td className="px-6 py-4 font-bold text-slate-900">
                        {formatCurrency(
                          payment.metadata.amount,
                          payment.metadata.currency,
                        )}
                      </td>
                      <td className="px-6 py-4 text-slate-600">
                        {formatDate(payment.metadata.webhookReceivedAt)}
                      </td>
                      <td className="px-6 py-4 text-slate-500">
                        {payment.metadata.reference}
                      </td>
                      <td className="px-6 py-4 text-right">
                        <Button onClick={(e) => handleMatchClick(payment.id, e)}>
                          Match to member
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile list */}
            <div className="block divide-y divide-slate-100 md:hidden">
              {filteredPayments.map((payment) => (
                <div
                  key={payment.id}
                  onClick={() => handleRowClick(payment.id)}
                  className="cursor-pointer space-y-4 p-4 transition-colors hover:bg-slate-50/50"
                >
                  <div className="flex items-start justify-between gap-3">
                    <TransferIdentity payment={payment} />
                    <p className="font-bold text-slate-900">
                      {formatCurrency(
                        payment.metadata.amount,
                        payment.metadata.currency,
                      )}
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <div>
                      <p className="text-slate-400">Received</p>
                      <p className="font-medium text-slate-700">
                        {formatDate(payment.metadata.webhookReceivedAt)}
                      </p>
                    </div>
                    <div>
                      <p className="text-slate-400">Reference</p>
                      <p className="break-all font-medium text-slate-700">
                        {payment.metadata.reference}
                      </p>
                    </div>
                  </div>

                  <Button
                    className="w-full"
                    onClick={(e) => handleMatchClick(payment.id, e)}
                  >
                    Match to member
                  </Button>
                </div>
              ))}
            </div>
          </>
        )}

        {/* Footer note */}
        <div className="border-t border-slate-100 bg-white p-4">
          <p className="text-xs text-slate-400">
            Transfers aren't linked to members automatically. Ask the member for
            their receipt and check the name, amount, time and reference before
            matching.
          </p>
        </div>
      </div>

      {/* --- MATCH TO MEMBER DIALOG --- */}
      <Dialog
        open={isMatchDialogOpen}
        onOpenChange={(open) => {
          if (!open) closeMatchDialog();
          else setIsMatchDialogOpen(true);
        }}
      >
        <DialogContent className="overflow-hidden rounded-2xl border-0 p-0 sm:max-w-[480px]">
          <DialogHeader className="flex flex-row items-center justify-between p-6 pb-4">
            <DialogTitle className="text-xl font-bold text-slate-900">
              Match to member
            </DialogTitle>
            <button
              onClick={closeMatchDialog}
              aria-label="Close"
              className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-500 hover:bg-slate-200"
            >
              <X size={16} />
            </button>
          </DialogHeader>

          <div className="space-y-6 px-6 pb-6">
            {/* Payment summary */}
            {selectedPayment && (
              <div className="flex items-start justify-between gap-4 rounded-xl bg-slate-100/70 p-4">
                <div>
                  <p className="text-xl font-extrabold text-slate-900">
                    {formatCurrency(
                      selectedPayment.metadata.amount,
                      selectedPayment.metadata.currency,
                    )}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    Transfer ID: {selectedPayment.id.slice(0, 8)}
                  </p>
                </div>
                <div className="space-y-1 text-right text-xs text-slate-500">
                  <p>{formatDate(selectedPayment.metadata.webhookReceivedAt)}</p>
                  <p className="break-all">{selectedPayment.metadata.reference}</p>
                </div>
              </div>
            )}

            {/* Member select */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-900">
                Who made this payment?
              </label>
              <Popover open={isComboboxOpen} onOpenChange={setIsComboboxOpen}>
                <PopoverTrigger
                  role="combobox"
                  aria-expanded={isComboboxOpen}
                  className="flex h-12 w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 text-left text-sm font-normal hover:bg-slate-50"
                >
                  <span className="flex items-center gap-2 truncate">
                    <User size={16} className="shrink-0 text-slate-400" />
                    {selectedMember ? (
                      <span className="truncate text-slate-900">
                        {selectedMember.name}
                      </span>
                    ) : (
                      <span className="text-slate-500">Select a member</span>
                    )}
                  </span>
                  <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                </PopoverTrigger>
                <PopoverContent
                  className="w-(--anchor-width) min-w-72 p-0"
                  align="start"
                >
                  <Command>
                    <CommandInput placeholder="Search by name or phone..." />
                    <CommandList>
                      {isLoadingMembers ? (
                        <div className="p-4 text-center text-sm text-slate-500">
                          Loading members...
                        </div>
                      ) : (
                        <>
                          <CommandEmpty>No member found.</CommandEmpty>
                          <CommandGroup>
                            {memberOptions.map((member) => (
                              <CommandItem
                                key={member.id}
                                value={`${member.name} ${member.phone}`}
                                onSelect={() => {
                                  setSelectedMemberId(member.id);
                                  setIsComboboxOpen(false);
                                }}
                              >
                                <Check
                                  className={cn(
                                    "mr-2 h-4 w-4 shrink-0",
                                    selectedMemberId === member.id
                                      ? "opacity-100"
                                      : "opacity-0",
                                  )}
                                />
                                <div className="flex min-w-0 flex-1 flex-col">
                                  <span className="truncate">{member.name}</span>
                                  <span className="truncate text-xs text-slate-400">
                                    {[member.phone, member.business]
                                      .filter(Boolean)
                                      .join(" · ")}
                                  </span>
                                </div>
                                <span className="ml-2 shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                                  {formatStatus(member.status)}
                                </span>
                              </CommandItem>
                            ))}
                          </CommandGroup>
                        </>
                      )}
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {/* Warning */}
            {selectedMember && (
              <div className="flex items-start gap-3 rounded-xl bg-[#fef0e6] p-4 text-[#c2410c]">
                <AlertCircle size={20} className="mt-0.5 shrink-0" />
                <p className="text-sm leading-relaxed">
                  <span className="font-semibold">{selectedMember.name}'s</span>{" "}
                  status changes to Paid and goes to HQ for verification. You
                  can't undo this yourself.
                </p>
              </div>
            )}

            <Button
              className="h-12 w-full rounded-xl bg-[#86efac] text-base font-semibold text-slate-600 hover:bg-[#4ade80] hover:text-slate-700 disabled:opacity-50"
              disabled={!selectedMemberId || updateStatusMutation.isPending}
              onClick={handleConfirmMatch}
            >
              {updateStatusMutation.isPending ? "Processing..." : "Mark as paid"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* --- PAYMENT DETAIL DRAWER (opens from the right on all screen sizes) --- */}
      <Drawer
        // direction="right"
        open={isDetailDrawerOpen}
        onOpenChange={setIsDetailDrawerOpen}
      >
        <DrawerContent className="fixed inset-y-0 right-0 left-auto bottom-auto mt-0 h-full w-full rounded-none sm:w-[400px] sm:rounded-l-xl">
          <div className="flex h-full w-full flex-col">
            <DrawerHeader className="border-b border-slate-100 px-6 py-4">
              <div className="flex items-center justify-between">
                <DrawerTitle>Payment details</DrawerTitle>
                <DrawerClose
                  aria-label="Close"
                  className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
                >
                  <X size={18} />
                </DrawerClose>
              </div>
            </DrawerHeader>

            <div className="flex-1 space-y-6 overflow-y-auto p-6">
              {isLoadingDetail && !detail ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                </div>
              ) : detail ? (
                <>
                  <div className="rounded-xl bg-slate-50 p-4 text-center">
                    <p className="mb-1 text-sm text-slate-500">Amount</p>
                    <p className="text-2xl font-bold text-slate-900">
                      {formatCurrency(
                        detail.metadata.amount,
                        detail.metadata.currency,
                      )}
                    </p>
                  </div>

                  <div className="space-y-4 text-sm">
                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Transfer ID</span>
                      <span className="font-medium text-slate-900">
                        {detail.id.slice(0, 8)}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Status</span>
                      <span className="rounded bg-emerald-100 px-2 py-0.5 text-xs font-medium text-emerald-800">
                        {formatStatus(detail.metadata.status)}
                      </span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Reference</span>
                      <span className="break-all text-right font-medium text-slate-900">
                        {detail.metadata.reference}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Received</span>
                      <span className="font-medium text-slate-900">
                        {formatDate(detail.metadata.webhookReceivedAt)}
                      </span>
                    </div>
                    {detail.metadata.description && (
                      <div className="flex justify-between gap-4 pb-2">
                        <span className="text-slate-500">Description</span>
                        <span className="max-w-[200px] text-right font-medium text-slate-900">
                          {detail.metadata.description}
                        </span>
                      </div>
                    )}
                  </div>

                  <Button
                    className="w-full"
                    onClick={() => {
                      setIsDetailDrawerOpen(false);
                      setIsMatchDialogOpen(true);
                    }}
                  >
                    Match to member
                  </Button>
                </>
              ) : (
                <div className="text-center text-slate-500">
                  Could not load payment details.
                </div>
              )}
            </div>
          </div>
        </DrawerContent>
      </Drawer>
    </div>
  );
};

export default PaymentTemplate;