"use client";

import React, { useState } from "react";
import {
  CreditCard,
  Clock,
  CheckCircle2,
  ClipboardList,
  Building2,
  ArrowRight,
  AlertCircle,
  X,
  User,
  Check,
  ChevronsUpDown,
  Loader2,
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

// --- API IMPORTS ---
// Adjust these paths to match your actual collection folder structure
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
  personalInformation: {
    firstName: string;
    lastName: string;
  };
  contactInformation: {
    phoneNumber: string;
  };
};

// --- Component ---

const PaymentTemplate = () => {
  const router = useRouter();
  const queryClient = useQueryClient();

  // State for Modals/Drawers
  const [isMatchDialogOpen, setIsMatchDialogOpen] = useState(false);
  const [isDetailDrawerOpen, setIsDetailDrawerOpen] = useState(false);
  const [selectedPaymentId, setSelectedPaymentId] = useState<string | null>(
    null,
  );
  const [openCombobox, setOpenCombobox] = useState(false);
  const [selectedMemberId, setSelectedMemberId] = useState<string>("");

  // --- Queries ---

  const { data: commissionData, isLoading: isLoadingCommission } = useQuery({
    queryKey: ["commissionSummary"],
    queryFn: getCommissionAggregate,
  });

  const { data: paymentsData, isLoading: isLoadingPayments } = useQuery({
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

  // --- Mutations ---
  const updateStatusMutation = useMutation({
    mutationFn: () => updatePaymentStatus(selectedMemberId, selectedPaymentId!),
    onSuccess: () => {
      toast.add({
        title: "Payment updated",
        description: "Member matched successfully.",
      });
      setIsMatchDialogOpen(false);
      setSelectedMemberId("");
      // Invalidate queries to refresh the data
      queryClient.invalidateQueries({ queryKey: ["payments"] });
      queryClient.invalidateQueries({ queryKey: ["paymentDetail"] });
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

  // --- Formatters ---
  const formatCurrency = (amount: number, currency: string = "NGN") => {
    return new Intl.NumberFormat("en-NG", {
      style: "currency",
      currency,
      minimumFractionDigits: 0,
    }).format(amount);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    }).format(date);
  };

  // --- Derived Data ---
  const payments = paymentsData?.data || [];

  // Safely navigate the nested members data structure
  const rawMembers = membersData?.data?.members?.data || [];

  // Format members for the dropdown
  const formattedMembers = rawMembers.map((m: MemberRecord) => ({
    id: m.id,
    name: `${m.personalInformation.firstName} ${m.personalInformation.lastName}`,
    phone: m.contactInformation?.phoneNumber || "",
  }));

  // Find the currently selected payment for the dialog
  const currentPayment = payments.find(
    (p: PaymentRecord) => p.id === selectedPaymentId,
  );

  // Find selected member name for the warning text
  const selectedMemberName =
    formattedMembers.find((m: any) => m.id === selectedMemberId)?.name ||
    "This member";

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

      {/* Stats Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {/* Card 1: Commission */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              {isLoadingCommission ? (
                <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
              ) : (
                formatCurrency(commissionData?.data?.totalCommission || 0)
              )}
            </h2>
            <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-emerald-100 text-emerald-600">
              <CreditCard size={16} strokeWidth={2.5} />
            </span>
          </div>
          <div className="mt-4">
            <p className="text-sm font-semibold text-slate-900">Commission</p>
            <button
              onClick={() => router.push("/spaces/commission")}
              className="mt-1 flex items-center gap-1 text-xs font-medium text-emerald-600 hover:underline cursor-pointer"
            >
              Withdraw to wallet <ArrowRight size={12} />
            </button>
          </div>
        </div>

        {/* Card 2: Awaiting payment */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              0
            </h2>
            <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-amber-100 text-amber-500">
              <Clock size={16} strokeWidth={2.5} />
            </span>
          </div>
          <div className="mt-4">
            <p className="text-sm font-semibold text-slate-900">
              Awaiting payment
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Not yet marked as paid
            </p>
          </div>
        </div>

        {/* Card 3: Ready to confirm */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              0
            </h2>
            <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-emerald-100 text-emerald-500">
              <CheckCircle2 size={16} strokeWidth={2.5} />
            </span>
          </div>
          <div className="mt-4">
            <p className="text-sm font-semibold text-slate-900">
              Ready to confirm
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Transfer received, waiting for you
            </p>
          </div>
        </div>

        {/* Card 4: Paid this week */}
        <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-start justify-between">
            <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">
              ₦126,000
            </h2>
            <span className="grid h-10 w-10 place-items-center rounded-[12px] bg-slate-100 text-slate-600">
              <ClipboardList size={16} strokeWidth={2.5} />
            </span>
          </div>
          <div className="mt-4">
            <p className="text-sm font-semibold text-slate-900">
              Paid this week
            </p>
            <p className="mt-1 text-xs text-slate-500">
              18 members · sent to HQ
            </p>
          </div>
        </div>
      </div>

      {/* Main Table Container */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {/* Toolbar */}
        <div className="flex flex-col gap-4 border-b border-slate-200 p-4 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative w-full sm:max-w-xs">
              <Input type="text" placeholder="Search name, phone or ID" />
            </div>
          </div>

          <div className="flex items-center gap-2 overflow-x-auto pb-1 xl:pb-0">
            <button className="cursor-pointer flex h-9 shrink-0 items-center gap-2 rounded-full bg-[#003338] px-4 text-sm font-medium text-white transition hover:bg-slate-800">
              To match
              <span className="grid h-5 w-5 place-items-center rounded-full bg-[#28E928] text-[10px] font-bold text-[#003338]">
                {payments.length}
              </span>
            </button>
            <button className="cursor-pointer flex h-9 shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
              Awaiting payment
              <span className="grid h-5 w-5 place-items-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                6
              </span>
            </button>
            <button className="cursor-pointer flex h-9 shrink-0 items-center gap-2 rounded-full border border-slate-200 bg-white px-4 text-sm font-medium text-slate-700 transition hover:bg-slate-50">
              Paid
              <span className="grid h-5 w-5 place-items-center rounded-full bg-slate-100 text-[10px] font-bold text-slate-600">
                19
              </span>
            </button>
          </div>
        </div>

        {/* Desktop Table */}
        <div className="hidden overflow-x-auto md:block">
          {isLoadingPayments ? (
            <div className="flex h-64 items-center justify-center text-slate-500">
              <Loader2 className="mr-2 h-5 w-5 animate-spin" /> Loading
              payments...
            </div>
          ) : (
            <table className="w-full min-w-200 text-left text-sm">
              <thead className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="px-6 py-4">Transfer from</th>
                  <th className="px-6 py-4">Amount</th>
                  <th className="px-6 py-4">Received</th>
                  <th className="px-6 py-4">Reference</th>
                  <th className="px-6 py-4 text-right"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((payment: PaymentRecord) => (
                  <tr
                    key={payment.id}
                    onClick={() => handleRowClick(payment.id)}
                    className="cursor-pointer transition-colors hover:bg-slate-50/50"
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                          <Building2 size={18} />
                        </span>
                        <div>
                          <p className="font-bold text-slate-900">
                            Transfer ID: {payment.id.slice(0, 8)}
                          </p>
                          <p className="text-xs text-slate-500">
                            {payment.metadata.status}
                          </p>
                        </div>
                      </div>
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
                      <Button
                        onClick={(e) => handleMatchClick(payment.id, e)}
                      >
                        Match to member
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        {/* Mobile Card List */}
        <div className="block divide-y divide-slate-100 md:hidden">
          {isLoadingPayments ? (
            <div className="p-4 text-center text-sm text-slate-500">
              Loading payments...
            </div>
          ) : (
            payments.map((payment: PaymentRecord) => (
              <div
                key={payment.id}
                onClick={() => handleRowClick(payment.id)}
                className="cursor-pointer p-4 space-y-4 transition-colors hover:bg-slate-50/50"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-slate-100 text-slate-600">
                      <Building2 size={18} />
                    </span>
                    <div>
                      <p className="font-bold text-slate-900">
                        Transfer ID: {payment.id.slice(0, 8)}
                      </p>
                      <p className="text-xs text-slate-500">
                        {payment.metadata.status}
                      </p>
                    </div>
                  </div>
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
                    <p className="font-medium text-slate-700">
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
            ))
          )}
        </div>

        {/* Footer Note */}
        <div className="border-t border-slate-100 bg-white p-4">
          <p className="text-xs text-slate-400">
            Transfers aren't linked to members automatically. Ask the member for
            their receipt and check the name, amount, time and reference before
            matching.
          </p>
        </div>
      </div>

      {/* --- MATCH TO MEMBER DIALOG --- */}
      <Dialog open={isMatchDialogOpen} onOpenChange={setIsMatchDialogOpen}>
        <DialogContent className="sm:max-w-[480px] p-0 overflow-hidden border-0 rounded-2xl">
          <DialogHeader className="p-6 pb-4 flex flex-row items-center justify-between">
            <DialogTitle className="text-xl font-bold text-slate-900">
              Match to member
            </DialogTitle>
            <button
              onClick={() => setIsMatchDialogOpen(false)}
              className="rounded-full h-8 w-8 flex items-center justify-center bg-slate-100 text-slate-500 hover:bg-slate-200"
            >
              <X size={16} />
            </button>
          </DialogHeader>

          <div className="px-6 pb-6 space-y-6">
            {/* Payment Summary Box (Dynamic) */}
            <div className="bg-slate-100/70 rounded-xl p-4 flex justify-between items-start">
              <div>
                <p className="text-xl font-extrabold text-slate-900">
                  {currentPayment
                    ? formatCurrency(
                        currentPayment.metadata.amount,
                        currentPayment.metadata.currency,
                      )
                    : "₦0"}
                </p>
                <p className="text-sm text-slate-500 mt-1">
                  from Transfer ID: {currentPayment?.id.slice(0, 8)}
                </p>
              </div>
              <div className="text-right text-xs text-slate-500 space-y-1">
                {/* If your API returns bank details in metadata, replace these */}
                <p>Access Bank ••••4821</p>
                <p>
                  {currentPayment
                    ? formatDate(currentPayment.metadata.webhookReceivedAt)
                    : ""}
                </p>
                <p>{currentPayment?.metadata.reference}</p>
              </div>
            </div>

            {/* Select Member */}
            <div className="space-y-2">
              <label className="text-sm font-semibold text-slate-900">
                Who made this payment?
              </label>
              <Popover open={openCombobox} onOpenChange={setOpenCombobox}>
                <PopoverTrigger>
                  <Button
                    variant="outline"
                    role="combobox"
                    aria-expanded={openCombobox}
                    className="w-full justify-between h-12 bg-white border-slate-200 text-slate-500 font-normal rounded-xl"
                  >
                    <div className="flex items-center gap-2 truncate">
                      <User size={16} className="text-slate-400 shrink-0" />
                      {selectedMemberId
                        ? formattedMembers.find(
                            (m: any) => m.id === selectedMemberId,
                          )?.name
                        : "Select member from pending submissions"}
                    </div>
                    <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-[400px] p-0" align="start">
                  <Command>
                    <CommandInput placeholder="Search members by name..." />
                    <CommandList>
                      <CommandEmpty>No member found.</CommandEmpty>
                      <CommandGroup>
                        {isLoadingMembers ? (
                          <div className="p-4 text-center text-sm text-slate-500">
                            Loading members...
                          </div>
                        ) : (
                          formattedMembers.map((member: any) => (
                            <CommandItem
                              key={member.id}
                              value={member.name}
                              onSelect={() => {
                                setSelectedMemberId(member.id);
                                setOpenCombobox(false);
                              }}
                            >
                              <Check
                                className={cn(
                                  "mr-2 h-4 w-4",
                                  selectedMemberId === member.id
                                    ? "opacity-100"
                                    : "opacity-0",
                                )}
                              />
                              <div className="flex flex-col">
                                <span>{member.name}</span>
                                <span className="text-xs text-slate-400">
                                  {member.phone}
                                </span>
                              </div>
                            </CommandItem>
                          ))
                        )}
                      </CommandGroup>
                    </CommandList>
                  </Command>
                </PopoverContent>
              </Popover>
            </div>

            {/* Warning Banner (Dynamic Name) */}
            <div className="bg-[#fef0e6] text-[#c2410c] p-4 rounded-xl flex items-start gap-3">
              <AlertCircle size={20} className="shrink-0 mt-0.5" />
              <p className="text-sm leading-relaxed">
                <span className="font-semibold">{selectedMemberName}'s</span>{" "}
                status changes to Paid and goes to HQ for verification. You
                can't undo this yourself.
              </p>
            </div>

            {/* Action Button */}
            <Button
              className="w-full h-12 bg-[#86efac] text-slate-600 font-semibold text-base rounded-xl hover:bg-[#4ade80] hover:text-slate-700 disabled:opacity-50"
              disabled={!selectedMemberId || updateStatusMutation.isPending}
              onClick={() => updateStatusMutation.mutate()}
            >
              {updateStatusMutation.isPending
                ? "Processing..."
                : "Mark as paid"}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* --- PAYMENT DETAIL DRAWER (RIGHT SIDE) --- */}
      <Drawer open={isDetailDrawerOpen} onOpenChange={setIsDetailDrawerOpen}>
        <DrawerContent className="fixed inset-y-0 right-0 h-full w-full sm:w-[400px] mt-0 rounded-none sm:rounded-l-xl">
          <div className="mx-auto w-full h-full flex flex-col">
            <DrawerHeader className="border-b border-slate-100 px-6 py-4">
              <div className="flex items-center justify-between">
                <DrawerTitle>Payment Details</DrawerTitle>
                <DrawerClose>
                  <button className="rounded-full p-2 hover:bg-slate-100 text-slate-500">
                    <X size={18} />
                  </button>
                </DrawerClose>
              </div>
            </DrawerHeader>

            <div className="flex-1 overflow-y-auto p-6 space-y-6">
              {isLoadingDetail ? (
                <div className="flex justify-center py-10">
                  <Loader2 className="h-6 w-6 animate-spin text-slate-400" />
                </div>
              ) : paymentDetailData?.data ? (
                <>
                  <div className="bg-slate-50 rounded-xl p-4 text-center">
                    <p className="text-sm text-slate-500 mb-1">Amount</p>
                    <p className="text-2xl font-bold text-slate-900">
                      {formatCurrency(
                        paymentDetailData.data.metadata.amount,
                        paymentDetailData.data.metadata.currency,
                      )}
                    </p>
                  </div>

                  <div className="space-y-4 text-sm">
                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Status</span>
                      <span className="font-medium text-slate-900 bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs">
                        {paymentDetailData.data.metadata.status}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Reference</span>
                      <span className="font-medium text-slate-900">
                        {paymentDetailData.data.metadata.reference}
                      </span>
                    </div>
                    <div className="flex justify-between border-b border-slate-100 pb-2">
                      <span className="text-slate-500">Date</span>
                      <span className="font-medium text-slate-900">
                        {formatDate(
                          paymentDetailData.data.metadata.webhookReceivedAt,
                        )}
                      </span>
                    </div>
                    <div className="flex justify-between pb-2">
                      <span className="text-slate-500">Description</span>
                      <span className="font-medium text-slate-900 text-right max-w-[200px]">
                        {paymentDetailData.data.metadata.description ||
                          "Deposit successfully from the right account"}
                      </span>
                    </div>
                  </div>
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
