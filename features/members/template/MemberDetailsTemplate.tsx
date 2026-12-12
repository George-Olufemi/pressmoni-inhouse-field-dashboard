"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import {
  AlertTriangle,
  ArrowLeft,
  Banknote,
  CalendarDays,
  Camera,
  Clock,
  Globe,
  Loader2,
  Mail,
  MapPin,
  MoreVertical,
  Pencil,
  Phone,
  Send,
  ShieldAlert,
  Trash2,
  Users,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/components/ui/toast";

import {
  getMemberById,
  editMemberData,
  updatePaymentStatus,
  deleteMember,
} from "@/collection/members";

// --- types ---

type Member = {
  id: string;
  personalInformation: {
    image?: string | null;
    gender: string;
    firstName: string;
    middleName?: string;
    lastName: string;
    dateOfBirth: string;
    nationality: string;
    maritalStatus: string;
    stateOfOrigin: string;
    religion?: string;
    employerOrBusinessName: string;
  };
  contactInformation: {
    email: string;
    phoneNumber: string;
    alternativePhoneNumber?: string;
  };
  memberImage: string | null;
  addresses: {
    businessAddress: {
      city: string;
      state: string;
      address: string;
      country: string;
      postalCode: string;
      location?: { latitude: number; longitude: number };
    };
    residentialAddress: {
      city: string;
      state: string;
      address: string;
      country: string;
      postalCode: string;
      location?: { latitude: number; longitude: number };
    };
  };
  familyInformation: {
    dependants: { name: string; relationship: string; dateOfBirth: string }[];
    spouseName: string;
    numberOfChildren: number;
    spousePhoneNumber: string;
  };
  identificationInformation: {
    bvn: string;
    nin: string;
    passport: string;
    votersCard: string;
    driversLicense: string;
    identificationType: string;
    identificationNumber: string;
  };
  emergencyContact: {
    address: string;
    fullName: string;
    phoneNumber: string;
    relationship: string;
    alternativePhoneNumber: string;
  };
  isApproved: boolean;
  isPaymentReceived: boolean;
  status: string;
  rejectReason: string | null;
  createdAt: string;
  updatedAt: string;
  approvedByUser: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  createdByUser: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
  rejectedByUser: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
  } | null;
};

type MemberResponse = {
  success: boolean;
  message: string;
  data: Member;
};

// --- helpers ---

function fullName(m: Member) {
  const p = m.personalInformation;
  return [p.firstName, p.middleName, p.lastName].filter(Boolean).join(" ");
}

function initials(m: Member) {
  const p = m.personalInformation;
  return (
    `${p.firstName?.[0] ?? ""}${p.lastName?.[0] ?? ""}`.toUpperCase() || "?"
  );
}

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function formatDateTime(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

function ageFromDob(dob: string | null) {
  if (!dob) return "";
  const d = new Date(dob);
  if (Number.isNaN(d.getTime())) return "";
  return String(
    Math.floor((Date.now() - d.getTime()) / (365.25 * 24 * 60 * 60 * 1000)),
  );
}

function statusMeta(m: Member) {
  const s = m.status?.toLowerCase();
  if (s === "approved" || s === "paid" || s === "verified")
    return {
      label: "Verified",
      dot: "bg-emerald-500",
      pill: "bg-emerald-50 text-emerald-700 border-emerald-100",
    };
  if (s === "awaitingpayment")
    return {
      label: "Awaiting payment",
      dot: "bg-amber-500",
      pill: "bg-amber-50 text-amber-700 border-amber-100",
    };
  if (s === "pending" || s === "under-review")
    return {
      label: "Pending",
      dot: "bg-slate-500",
      pill: "bg-slate-100 text-slate-700 border-slate-200",
    };
  if (s === "rejected" || s === "cancelled")
    return {
      label: "Rejected",
      dot: "bg-rose-500",
      pill: "bg-rose-50 text-rose-700 border-rose-100",
    };
  if (s === "draft")
    return {
      label: "Draft",
      dot: "bg-slate-400",
      pill: "bg-slate-100 text-slate-600 border-slate-200",
    };
  return {
    label: "Requires attention",
    dot: "bg-orange-500",
    pill: "bg-orange-50 text-orange-700 border-orange-100",
  };
}

function Field({
  label,
  value,
  icon: Icon,
}: {
  label: string;
  value: React.ReactNode;
  icon?: React.ComponentType<{ size?: number; className?: string }>;
}) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">
        {Icon && <Icon size={12} className="text-slate-400" />}
        {label}
      </p>
      <p className="mt-1 wrap-break-word text-sm font-medium text-slate-900">
        {value || "—"}
      </p>
    </div>
  );
}

function Card({
  title,
  children,
  action,
  highlight,
}: {
  title: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  highlight?: "warning";
}) {
  return (
    <section
      className={`rounded-xl border bg-white p-4 sm:p-6 ${
        highlight === "warning" ? "border-orange-400" : "border-slate-200"
      }`}
    >
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <h2 className="text-sm font-semibold text-slate-900">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

function Grid({ children }: { children: React.ReactNode }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {children}
    </div>
  );
}

function IconRow({
  icon: Icon,
  label,
  value,
}: {
  icon: React.ComponentType<{ size?: number; className?: string }>;
  label: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-start gap-3 rounded-lg border border-slate-100 bg-slate-50/50 p-3">
      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-white text-slate-500 ring-1 ring-slate-100">
        <Icon size={14} />
      </span>
      <div className="min-w-0">
        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
          {label}
        </p>
        <p className="wrap-break-word text-sm font-medium text-slate-900">
          {value || "—"}
        </p>
      </div>
    </div>
  );
}

// --- page ---

export default function MemberDetailsTemplate() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const params = useParams<{ id?: string; memberId?: string }>();
  const memberId = params?.id ?? params?.memberId;

  const [callOpen, setCallOpen] = useState(false);
  const [payOpen, setPayOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [editOpen, setEditOpen] = useState(false);
  const [editForm, setEditForm] = useState<Member | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery<
    MemberResponse,
    Error
  >({
    queryKey: ["member", memberId],
    queryFn: () => getMemberById(memberId as string),
    enabled: !!memberId,
    staleTime: 0,
    refetchOnMount: "always",
  });

  const member = data?.data;

  // Seed the edit form once member is available
  useEffect(() => {
    if (member) setEditForm(member);
  }, [member]);

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ["member", memberId] });
    queryClient.invalidateQueries({ queryKey: ["members"] });
  };

  const editMutation = useMutation({
    mutationFn: () => editMemberData(memberId as string),
    onSuccess: () => {
      toast.add({
        title: "Record updated",
        description: "The member record has been updated.",
      });
      setEditOpen(false);
      refresh();
    },
    onError: (err: Error) =>
      toast.add({ title: "Failed to update", description: err.message }),
  });

  const payMutation = useMutation({
    mutationFn: () => updatePaymentStatus(memberId as string),
    onSuccess: () => {
      toast.add({
        title: "Payment recorded",
        description: "The member has been marked as paid.",
      });
      setPayOpen(false);
      refresh();
    },
    onError: (err: Error) =>
      toast.add({
        title: "Failed to update payment",
        description: err.message,
      }),
  });

  const deleteMutation = useMutation({
    mutationFn: () => deleteMember(memberId as string),
    onSuccess: () => {
      toast.add({
        title: "Member deleted",
        description: "The member record has been removed.",
      });
      setDeleteOpen(false);
      router.push("/spaces/members");
    },
    onError: (err: Error) =>
      toast.add({ title: "Failed to delete", description: err.message }),
  });

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading member…
      </div>
    );
  }

  if (isError || !member) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 px-4 text-center">
        <AlertTriangle className="h-6 w-6 text-destructive" />
        <p className="text-sm text-slate-500">Unable to load this member.</p>
        <p className="text-xs text-slate-400">{error?.message}</p>
        <div className="flex flex-wrap justify-center gap-2">
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push("/spaces/members")}
          >
            Back to members
          </Button>
        </div>
      </div>
    );
  }

  const meta = statusMeta(member);
  const p = member.personalInformation;
  const c = member.contactInformation;
  const addr = member.addresses;
  const fam = member.familyInformation;
  const id = member.identificationInformation;
  const ec = member.emergencyContact;
  const age = ageFromDob(p.dateOfBirth);
  const needsAttention = meta.label === "Requires attention";
  const gps = addr.residentialAddress.location;

  return (
    <div className="space-y-5">
      {/* Breadcrumb */}
      <div className="flex flex-wrap items-center gap-2 text-sm text-slate-500">
        <button
          onClick={() => router.push("/spaces/members")}
          className="inline-flex cursor-pointer items-center gap-1.5 font-semibold text-emerald-700 hover:underline"
        >
          <ArrowLeft size={16} /> Members
        </button>
        <span className="text-slate-300">/</span>
        <span className="truncate text-slate-700">{fullName(member)}</span>
      </div>

      {/* Hero */}
      <section className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:p-6 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
          <Avatar className="h-16 w-16 shrink-0">
            {p.image ? (
              <AvatarImage src={p.image} alt={fullName(member)} />
            ) : null}
            <AvatarFallback className="bg-lime-300 text-base font-bold text-lime-900">
              {initials(member)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
                {fullName(member)}
              </h1>
              <Badge
                variant="outline"
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${meta.pill}`}
              >
                <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                {meta.label}
              </Badge>
            </div>
            <p className="mt-1 text-xs text-slate-500 sm:text-sm">
              Registered {formatDateTime(member.createdAt)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500">
              {addr.residentialAddress.city}, {addr.residentialAddress.state}
            </p>
          </div>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row lg:shrink-0">
          <Button
            variant="outline"
            className="gap-2"
            disabled={!c.phoneNumber}
            onClick={() => setCallOpen(true)}
          >
            <Phone size={15} /> Call member
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger
              render={
                <Button variant="outline" size="icon" aria-label="Actions" />
              }
            >
              <MoreVertical size={16} />
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-56">
              <DropdownMenuItem onClick={() => setEditOpen(true)}>
                <Pencil size={14} className="mr-2" /> Edit member record
              </DropdownMenuItem>
              <DropdownMenuItem onClick={() => setPayOpen(true)}>
                <Banknote size={14} className="mr-2" /> Mark as paid
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="text-destructive focus:text-destructive"
                onClick={() => setDeleteOpen(true)}
              >
                <Trash2 size={14} className="mr-2" /> Delete member record
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </section>

      {needsAttention && (
        <section className="flex items-start gap-3 rounded-xl border border-orange-200 bg-orange-50 p-4 sm:p-5">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-orange-600" />
          <div className="min-w-0">
            <b className="block text-sm font-semibold text-orange-900">
              Action needed: Confirm the member&apos;s residential address
            </b>
            <p className="mt-1 text-xs leading-5 text-orange-800">
              The Verification Team couldn&apos;t match the address to the GPS
              location captured
              {gps
                ? ` (${gps.latitude.toFixed(4)}° N, ${gps.longitude.toFixed(
                    4,
                  )}° E)`
                : ""}
              . Visit or call the member, confirm the address, then update the
              record.
            </p>
            {member.rejectedByUser && (
              <p className="mt-2 text-[11px] text-orange-700/80">
                Returned by{" "}
                <b>
                  {member.rejectedByUser.firstName}{" "}
                  {member.rejectedByUser.lastName}
                </b>{" "}
                · {formatDateTime(member.updatedAt)}
              </p>
            )}
            {member.rejectReason && (
              <p className="mt-1 text-[11px] italic text-orange-700/80">
                “{member.rejectReason}”
              </p>
            )}
          </div>
        </section>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Card title="Personal information">
            <Grid>
              <Field label="Full name" value={fullName(member)} />
              <Field
                label="Date of birth"
                value={
                  p.dateOfBirth
                    ? `${formatDate(p.dateOfBirth)}${age ? ` (${age})` : ""}`
                    : "—"
                }
              />
              <Field label="Gender" value={p.gender} />
              <Field label="Marital status" value={p.maritalStatus} />
              <Field label="Nationality" value={p.nationality} />
              <Field label="State of origin" value={p.stateOfOrigin} />
              <Field label="Religion" value={p.religion} />
              <Field
                label="Occupation"
                value={p.employerOrBusinessName || "—"}
                icon={Users}
              />
            </Grid>
          </Card>

          <Card title="Contact">
            <Grid>
              <IconRow
                icon={Phone}
                label="Phone"
                value={
                  c.phoneNumber
                    ? `+234 ${c.phoneNumber.replace(/^0/, "")}`
                    : "—"
                }
              />
              <IconRow
                icon={Phone}
                label="Alt. phone"
                value={
                  c.alternativePhoneNumber
                    ? `+234 ${c.alternativePhoneNumber.replace(/^0/, "")}`
                    : "—"
                }
              />
              <IconRow icon={Mail} label="Email" value={c.email} />
            </Grid>
          </Card>

          <Card
            title="Address"
            highlight={needsAttention ? "warning" : undefined}
            action={
              needsAttention ? (
                <span className="rounded-full border border-orange-200 bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-700">
                  Needs review
                </span>
              ) : null
            }
          >
            <Grid>
              <Field
                label="Residential"
                icon={MapPin}
                value={
                  <span className="leading-6">
                    {addr.residentialAddress.address}
                    <br />
                    {addr.residentialAddress.city},{" "}
                    {addr.residentialAddress.state}
                    <br />
                    {addr.residentialAddress.postalCode},{" "}
                    {addr.residentialAddress.country}
                  </span>
                }
              />
              <Field
                label="GPS captured"
                icon={Globe}
                value={
                  gps ? (
                    <span className="tabular-nums">
                      {gps.latitude.toFixed(4)}° N, {gps.longitude.toFixed(4)}°
                      E
                    </span>
                  ) : (
                    "—"
                  )
                }
              />
              <Field
                label="Business"
                icon={MapPin}
                value={
                  addr.businessAddress.address ===
                  addr.residentialAddress.address ? (
                    "Same as residential"
                  ) : (
                    <span className="leading-6">
                      {addr.businessAddress.address}
                      <br />
                      {addr.businessAddress.city}, {addr.businessAddress.state}
                    </span>
                  )
                }
              />
            </Grid>
          </Card>

          <Card title="Family information">
            <Grid>
              <Field label="Spouse name" value={fam.spouseName || "—"} />
              <Field
                label="Spouse phone"
                value={
                  fam.spousePhoneNumber
                    ? `+234 ${fam.spousePhoneNumber.replace(/^0/, "")}`
                    : "—"
                }
              />
              <Field
                label="Number of children"
                value={String(fam.numberOfChildren ?? 0)}
              />
            </Grid>

            <div className="mt-5">
              <p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Dependants
              </p>
              {fam.dependants?.length ? (
                <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {fam.dependants.map((d, i) => (
                    <li
                      key={`${d.name}-${i}`}
                      className="flex items-center justify-between gap-2 rounded-lg border border-slate-100 bg-slate-50/50 px-3 py-2"
                    >
                      <div className="min-w-0">
                        <b className="block truncate text-sm font-medium text-slate-900">
                          {d.name}
                        </b>
                        <small className="text-xs text-slate-500">
                          {d.relationship}
                        </small>
                      </div>
                      <small className="shrink-0 text-xs text-slate-500">
                        {formatDate(d.dateOfBirth)}
                      </small>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-sm text-slate-500">
                  No dependants recorded.
                </p>
              )}
            </div>
          </Card>

          <Card title="Identification">
            <Grid>
              <Field label="ID type" value={id.identificationType || "—"} />
              <Field label="ID number" value={id.identificationNumber || "—"} />
              <Field label="BVN" value={id.bvn || "—"} />
              <Field label="NIN" value={id.nin || "—"} />
              <Field label="Passport" value={id.passport || "—"} />
              <Field label="Voter's card" value={id.votersCard || "—"} />
              <Field
                label="Driver's license"
                value={id.driversLicense || "—"}
              />
            </Grid>
          </Card>

          <Card title="Emergency contact">
            <Grid>
              <Field label="Full name" value={ec.fullName} />
              <Field label="Relationship" value={ec.relationship} />
              <Field
                label="Phone"
                value={
                  ec.phoneNumber
                    ? `+234 ${ec.phoneNumber.replace(/^0/, "")}`
                    : "—"
                }
              />
              <Field
                label="Alt. phone"
                value={
                  ec.alternativePhoneNumber
                    ? `+234 ${ec.alternativePhoneNumber.replace(/^0/, "")}`
                    : "—"
                }
              />
              <Field label="Address" value={ec.address} />
            </Grid>
          </Card>
        </div>

        {/* Right column */}
        <div className="space-y-5">
          <Card title="Record summary">
            <Grid>
              <Field label="Status" value={meta.label} />
              <Field
                label="Approved"
                value={member.isApproved ? "Yes" : "No"}
              />
              <Field
                label="Payment received"
                value={member.isPaymentReceived ? "Yes" : "No"}
              />
              <Field
                label="Approved by"
                value={
                  member.approvedByUser
                    ? `${member.approvedByUser.firstName} ${member.approvedByUser.lastName}`
                    : "—"
                }
              />
              <Field
                label="Created by"
                value={
                  member.createdByUser
                    ? `${member.createdByUser.firstName} ${member.createdByUser.lastName}`
                    : "—"
                }
              />
              <Field
                label="Returned by"
                value={
                  member.rejectedByUser
                    ? `${member.rejectedByUser.firstName} ${member.rejectedByUser.lastName}`
                    : "—"
                }
              />
            </Grid>
          </Card>

          <Card title="Review timeline">
            <ol className="relative space-y-5 before:absolute before:bottom-2 before:left-2.25 before:top-2 before:w-px before:bg-slate-200">
              {[
                {
                  icon: ShieldAlert,
                  tone: "text-orange-600",
                  title: needsAttention
                    ? "Returned for correction"
                    : "Awaiting review",
                  detail: member.rejectedByUser
                    ? `${member.rejectedByUser.firstName} ${member.rejectedByUser.lastName} · ${formatDateTime(
                        member.updatedAt,
                      )}`
                    : formatDateTime(member.updatedAt),
                },
                ...(member.isPaymentReceived
                  ? [
                      {
                        icon: Banknote,
                        tone: "text-blue-600",
                        title: "Paid",
                        detail: `Confirmed · ${formatDateTime(
                          member.updatedAt,
                        )}`,
                      },
                    ]
                  : []),
                ...(member.status?.toLowerCase() === "awaitingpayment"
                  ? [
                      {
                        icon: Clock,
                        tone: "text-amber-600",
                        title: "Awaiting payment",
                        detail: formatDateTime(member.updatedAt),
                      },
                    ]
                  : []),
                {
                  icon: Send,
                  tone: "text-slate-600",
                  title: "Pending · submitted",
                  detail: member.createdByUser
                    ? `${member.createdByUser.firstName} ${member.createdByUser.lastName} · ${formatDateTime(
                        member.createdAt,
                      )}`
                    : formatDateTime(member.createdAt),
                },
              ].map((step, idx) => {
                const Icon = step.icon;
                return (
                  <li key={idx} className="relative flex gap-3">
                    <span className="relative z-10 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-white">
                      <Icon size={14} className={step.tone} />
                    </span>
                    <div className="min-w-0">
                      <b className="block text-sm font-semibold text-slate-900">
                        {step.title}
                      </b>
                      <small className="block wrap-break-word text-xs text-slate-500">
                        {step.detail}
                      </small>
                    </div>
                  </li>
                );
              })}
            </ol>
          </Card>

          <Card title="Registration">
            <Grid>
              <Field
                label="Registered"
                icon={CalendarDays}
                value={formatDateTime(member.createdAt)}
              />
              <Field
                label="Last updated"
                icon={CalendarDays}
                value={formatDateTime(member.updatedAt)}
              />
            </Grid>
          </Card>

          <Card title="Member photo">
            <div className="flex items-center gap-3 rounded-lg bg-slate-50 p-3">
              <span className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-lime-100 text-lime-700">
                <Camera size={20} />
              </span>
              <div className="min-w-0 flex-1">
                <b className="block text-sm font-semibold text-slate-900">
                  Photo taken at registration
                </b>
                <small className="block truncate text-xs text-slate-500">
                  {p.image ? p.image.split("/").pop() : "No photo on file"}
                </small>
              </div>
            </div>

            {p.image && (
              <div className="mt-3 overflow-hidden rounded-lg border border-slate-200">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={p.image}
                  alt={fullName(member)}
                  className="h-48 w-full object-cover"
                />
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Call confirmation */}
      <AlertDialog open={callOpen} onOpenChange={setCallOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Call {fullName(member)}?</AlertDialogTitle>
            <AlertDialogDescription>
              You&apos;re about to dial{" "}
              <b className="text-slate-900">{c.phoneNumber}</b> from this
              device. Continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={() => {
                if (c.phoneNumber) {
                  window.location.href = `tel:${c.phoneNumber}`;
                }
                setCallOpen(false);
              }}
            >
              <Phone size={14} className="mr-2" /> Call
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Mark as paid confirmation */}
      <AlertDialog open={payOpen} onOpenChange={setPayOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Mark member as paid?</AlertDialogTitle>
            <AlertDialogDescription>
              {fullName(member)} will be marked as having paid. This updates the
              member&apos;s payment status and the record summary immediately.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={payMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                payMutation.mutate();
              }}
              disabled={payMutation.isPending}
              className="gap-2 bg-emerald-600 text-white hover:bg-emerald-700"
            >
              {payMutation.isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Banknote size={14} />
              )}
              {payMutation.isPending ? "Recording…" : "Confirm payment"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Delete confirmation */}
      <AlertDialog open={deleteOpen} onOpenChange={setDeleteOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this member?</AlertDialogTitle>
            <AlertDialogDescription>
              {fullName(member)} will be permanently removed from your member
              list. This cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={deleteMutation.isPending}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                deleteMutation.mutate();
              }}
              disabled={deleteMutation.isPending}
              className="gap-2 bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {deleteMutation.isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Trash2 size={14} />
              )}
              {deleteMutation.isPending ? "Deleting…" : "Delete member"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* Edit member dialog */}
      <Dialog
        open={editOpen}
        onOpenChange={(open) => {
          if (!open) setEditForm(member);
          setEditOpen(open);
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-3xl overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit member record</DialogTitle>
            <DialogDescription>
              Update {fullName(member)}&apos;s details, then save to submit the
              changes.
            </DialogDescription>
          </DialogHeader>

          {editForm && (
            <div className="space-y-6">
              {/* Personal */}
              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Personal information
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <EditField
                    label="First name"
                    value={editForm.personalInformation.firstName}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        personalInformation: {
                          ...editForm.personalInformation,
                          firstName: v,
                        },
                      })
                    }
                  />
                  <EditField
                    label="Middle name"
                    value={editForm.personalInformation.middleName ?? ""}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        personalInformation: {
                          ...editForm.personalInformation,
                          middleName: v,
                        },
                      })
                    }
                  />
                  <EditField
                    label="Last name"
                    value={editForm.personalInformation.lastName}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        personalInformation: {
                          ...editForm.personalInformation,
                          lastName: v,
                        },
                      })
                    }
                  />
                  <EditField
                    label="Gender"
                    value={editForm.personalInformation.gender}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        personalInformation: {
                          ...editForm.personalInformation,
                          gender: v,
                        },
                      })
                    }
                  />
                  <EditField
                    label="Date of birth"
                    value={editForm.personalInformation.dateOfBirth.slice(
                      0,
                      10,
                    )}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        personalInformation: {
                          ...editForm.personalInformation,
                          dateOfBirth: v,
                        },
                      })
                    }
                    type="date"
                  />
                  <EditField
                    label="Marital status"
                    value={editForm.personalInformation.maritalStatus}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        personalInformation: {
                          ...editForm.personalInformation,
                          maritalStatus: v,
                        },
                      })
                    }
                  />
                  <EditField
                    label="Nationality"
                    value={editForm.personalInformation.nationality}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        personalInformation: {
                          ...editForm.personalInformation,
                          nationality: v,
                        },
                      })
                    }
                  />
                  <EditField
                    label="State of origin"
                    value={editForm.personalInformation.stateOfOrigin}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        personalInformation: {
                          ...editForm.personalInformation,
                          stateOfOrigin: v,
                        },
                      })
                    }
                  />
                  <EditField
                    label="Religion"
                    value={editForm.personalInformation.religion ?? ""}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        personalInformation: {
                          ...editForm.personalInformation,
                          religion: v,
                        },
                      })
                    }
                  />
                  <EditField
                    label="Occupation / business"
                    value={
                      editForm.personalInformation.employerOrBusinessName
                    }
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        personalInformation: {
                          ...editForm.personalInformation,
                          employerOrBusinessName: v,
                        },
                      })
                    }
                  />
                </div>
              </div>

              {/* Contact */}
              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Contact
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <EditField
                    label="Phone"
                    value={editForm.contactInformation.phoneNumber}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        contactInformation: {
                          ...editForm.contactInformation,
                          phoneNumber: v,
                        },
                      })
                    }
                  />
                  <EditField
                    label="Alt. phone"
                    value={
                      editForm.contactInformation.alternativePhoneNumber ?? ""
                    }
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        contactInformation: {
                          ...editForm.contactInformation,
                          alternativePhoneNumber: v,
                        },
                      })
                    }
                  />
                  <EditField
                    label="Email"
                    value={editForm.contactInformation.email}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        contactInformation: {
                          ...editForm.contactInformation,
                          email: v,
                        },
                      })
                    }
                    type="email"
                    className="sm:col-span-2"
                  />
                </div>
              </div>

              {/* Residential address */}
              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Residential address
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <EditField
                    label="Street address"
                    value={editForm.addresses.residentialAddress.address}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        addresses: {
                          ...editForm.addresses,
                          residentialAddress: {
                            ...editForm.addresses.residentialAddress,
                            address: v,
                          },
                        },
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <EditField
                    label="City"
                    value={editForm.addresses.residentialAddress.city}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        addresses: {
                          ...editForm.addresses,
                          residentialAddress: {
                            ...editForm.addresses.residentialAddress,
                            city: v,
                          },
                        },
                      })
                    }
                  />
                  <EditField
                    label="State"
                    value={editForm.addresses.residentialAddress.state}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        addresses: {
                          ...editForm.addresses,
                          residentialAddress: {
                            ...editForm.addresses.residentialAddress,
                            state: v,
                          },
                        },
                      })
                    }
                  />
                  <EditField
                    label="Postal code"
                    value={
                      editForm.addresses.residentialAddress.postalCode
                    }
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        addresses: {
                          ...editForm.addresses,
                          residentialAddress: {
                            ...editForm.addresses.residentialAddress,
                            postalCode: v,
                          },
                        },
                      })
                    }
                  />
                  <EditField
                    label="Country"
                    value={editForm.addresses.residentialAddress.country}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        addresses: {
                          ...editForm.addresses,
                          residentialAddress: {
                            ...editForm.addresses.residentialAddress,
                            country: v,
                          },
                        },
                      })
                    }
                  />
                </div>
              </div>

              {/* Business address */}
              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Business address
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <EditField
                    label="Street address"
                    value={editForm.addresses.businessAddress.address}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        addresses: {
                          ...editForm.addresses,
                          businessAddress: {
                            ...editForm.addresses.businessAddress,
                            address: v,
                          },
                        },
                      })
                    }
                    className="sm:col-span-2"
                  />
                  <EditField
                    label="City"
                    value={editForm.addresses.businessAddress.city}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        addresses: {
                          ...editForm.addresses,
                          businessAddress: {
                            ...editForm.addresses.businessAddress,
                            city: v,
                          },
                        },
                      })
                    }
                  />
                  <EditField
                    label="State"
                    value={editForm.addresses.businessAddress.state}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        addresses: {
                          ...editForm.addresses,
                          businessAddress: {
                            ...editForm.addresses.businessAddress,
                            state: v,
                          },
                        },
                      })
                    }
                  />
                </div>
              </div>

              {/* Family */}
              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Family
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <EditField
                    label="Spouse name"
                    value={editForm.familyInformation.spouseName}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        familyInformation: {
                          ...editForm.familyInformation,
                          spouseName: v,
                        },
                      })
                    }
                  />
                  <EditField
                    label="Spouse phone"
                    value={editForm.familyInformation.spousePhoneNumber}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        familyInformation: {
                          ...editForm.familyInformation,
                          spousePhoneNumber: v,
                        },
                      })
                    }
                  />
                </div>
              </div>

              {/* Emergency contact */}
              <div>
                <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-slate-500">
                  Emergency contact
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  <EditField
                    label="Full name"
                    value={editForm.emergencyContact.fullName}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        emergencyContact: {
                          ...editForm.emergencyContact,
                          fullName: v,
                        },
                      })
                    }
                  />
                  <EditField
                    label="Relationship"
                    value={editForm.emergencyContact.relationship}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        emergencyContact: {
                          ...editForm.emergencyContact,
                          relationship: v,
                        },
                      })
                    }
                  />
                  <EditField
                    label="Phone"
                    value={editForm.emergencyContact.phoneNumber}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        emergencyContact: {
                          ...editForm.emergencyContact,
                          phoneNumber: v,
                        },
                      })
                    }
                  />
                  <EditField
                    label="Address"
                    value={editForm.emergencyContact.address}
                    onChange={(v) =>
                      setEditForm({
                        ...editForm,
                        emergencyContact: {
                          ...editForm.emergencyContact,
                          address: v,
                        },
                      })
                    }
                    className="sm:col-span-2"
                  />
                </div>
              </div>
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => {
                setEditOpen(false);
                setEditForm(member);
              }}
              disabled={editMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              onClick={() => editMutation.mutate()}
              disabled={editMutation.isPending}
              className="gap-2"
            >
              {editMutation.isPending ? (
                <Loader2 size={14} className="animate-spin" />
              ) : (
                <Pencil size={14} />
              )}
              {editMutation.isPending ? "Saving…" : "Save changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function EditField({
  label,
  value,
  onChange,
  type = "text",
  className,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  type?: string;
  className?: string;
}) {
  return (
    <div className={`space-y-1.5 ${className ?? ""}`}>
      <Label className="text-xs font-semibold">{label}</Label>
      <Input
        value={value}
        type={type}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}