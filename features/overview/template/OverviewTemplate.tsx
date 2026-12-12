"use client";

import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ChevronRight,
  ClipboardList,
  Clock,
  Loader2,
  UserPlus,
  Users,
  CalendarDays,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

import { getOverviewStats } from "@/collection/overview";
import { getUserSession } from "@/collection";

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
    employerOrBusinessName: string;
  };
  contactInformation: {
    email: string;
    phoneNumber: string;
    alternativePhoneNumber?: string;
  };
  addresses: {
    businessAddress: {
      city: string;
      state: string;
      address: string;
      country: string;
      postalCode: string;
    };
    residentialAddress: {
      city: string;
      state: string;
      address: string;
      country: string;
      postalCode: string;
    };
  };
  identificationInformation: {
    bvn: string;
    nin: string;
    identificationType: string;
    identificationNumber: string;
  };
  isApproved: boolean;
  isPaymentReceived: boolean;
  status: string;
  rejectReason: string | null;
  createdAt: string;
  updatedAt: string;
};

type OverviewResponse = {
  success: boolean;
  message: string;
  data: {
    overview: {
      totalMembers: number;
      activeMembers: number;
      inactiveMembers: number;
      pendingMembers: number;
      membersToday: number;
      membersThisMonth: number;
    };
    members: {
      total: number;
      currentPage: number;
      totalPages: number;
      limit: number;
      data: Member[];
    };
  };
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

function timeAgo(iso: string | null) {
  if (!iso) return "—";
  const d = new Date(iso).getTime();
  const diff = Date.now() - d;
  const mins = Math.floor(diff / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days === 1) return "Yesterday";
  return new Date(iso).toLocaleDateString(undefined, {
    day: "numeric",
    month: "short",
  });
}

function statusMeta(m: Member) {
  const s = m.status?.toLowerCase();
  if (s === "approved" || s === "verified" || s === "paid")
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
  return {
    label: "Requires attention",
    dot: "bg-orange-500",
    pill: "bg-orange-50 text-orange-700 border-orange-100",
  };
}

// --- primitives ---

function StatCard({
  value,
  label,
  sub,
  icon: Icon,
  tone = "emerald",
}: {
  value: string;
  label: string;
  sub: string;
  icon: React.ComponentType<{ size?: number }>;
  tone?: "emerald" | "amber" | "slate";
}) {
  const toneClass =
    tone === "amber"
      ? "bg-amber-100/50 text-amber-700"
      : tone === "slate"
        ? "bg-slate-100 text-slate-700"
        : "bg-lime-100/60 text-lime-700";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <b className="block text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl">
            {value}
          </b>
          <p className="mt-2 text-sm font-semibold text-slate-900">{label}</p>
          <p className="mt-0.5 text-xs text-slate-500">{sub}</p>
        </div>
        <span
          className={`grid h-10 w-10 shrink-0 place-items-center rounded-lg ${toneClass}`}
        >
          <Icon size={20} />
        </span>
      </div>
    </div>
  );
}

// --- page ---

export default function OverviewTemplate() {
  const router = useRouter();
  const user = getUserSession<{ firstName?: string; lastName?: string }>();
  const firstName = user?.firstName || "there";

  const { data, isLoading, isError, error, refetch } = useQuery<
    OverviewResponse,
    Error
  >({
    queryKey: ["overview", "stats"],
    queryFn: getOverviewStats,
    staleTime: 0,
    refetchOnMount: "always",
  });

  const overview = data?.data?.overview;
  const recentMembers = data?.data?.members?.data ?? [];

  const needsAttention = useMemo(() => {
    return recentMembers.filter((m) => {
      const s = m.status?.toLowerCase();
      return s === "rejected" || s === "cancelled";
    });
  }, [recentMembers]);

  const hasDailyData = false;

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading overview…
      </div>
    );
  }

  if (isError || !overview) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 px-4 text-center">
        <AlertCircle className="h-6 w-6 text-destructive" />
        <p className="text-sm text-slate-500">Unable to load overview.</p>
        <p className="text-xs text-slate-400">{error?.message}</p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl lg:text-3xl">
            Welcome, {firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            You've registered {overview.membersThisMonth} member
            {overview.membersThisMonth !== 1 ? "s" : ""} this month.
          </p>
        </div>
        <Button
          onClick={() => router.push("/spaces/register")}
          className="w-full shrink-0 gap-2 sm:w-auto"
        >
          <UserPlus size={16} /> Register new member
        </Button>
      </section>

      {/* Stat cards — 1 col on mobile, 2 on sm, 4 on xl */}
      <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 xl:grid-cols-4">
        <StatCard
          value={String(overview.totalMembers)}
          label="Total registrations"
          sub="All time"
          icon={Users}
          tone="emerald"
        />
        <StatCard
          value={String(overview.membersThisMonth)}
          label="This month"
          sub="Monday to today"
          icon={CalendarDays}
          tone="emerald"
        />
        <StatCard
          value={String(overview.pendingMembers)}
          label="Awaiting review"
          sub="With verification team"
          icon={Clock}
          tone="amber"
        />
        <StatCard
          value={String(needsAttention.length)}
          label="Needs attention"
          sub="Returned for fixes"
          icon={ClipboardList}
          tone="slate"
        />
      </section>

      {/* Main grid — stacks below lg */}
      <div className="grid gap-4 lg:grid-cols-[1.6fr_1fr] lg:gap-5">
        {/* Recent registrations */}
        <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
          <div className="flex flex-wrap items-start justify-between gap-2 border-b border-slate-100 p-4 sm:p-5">
            <div className="min-w-0">
              <h2 className="text-base font-bold text-slate-900">
                Recent registrations
              </h2>
              <p className="mt-0.5 text-sm text-slate-500">
                Your latest member submissions
              </p>
            </div>
            <button
              onClick={() => router.push("/spaces/members")}
              className="shrink-0 text-sm font-semibold text-emerald-600 hover:underline"
            >
              View all
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentMembers.map((m) => {
              const meta = statusMeta(m);
              return (
                <button
                  key={m.id}
                  onClick={() => router.push(`/spaces/members/${m.id}`)}
                  className="flex w-full flex-col gap-2 p-4 text-left transition hover:bg-slate-50/60 sm:flex-row sm:items-center sm:justify-between sm:gap-4"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar className="h-9 w-9 shrink-0">
                      {m.personalInformation.image ? (
                        <AvatarImage
                          src={m.personalInformation.image}
                          alt={fullName(m)}
                        />
                      ) : null}
                      <AvatarFallback className="bg-lime-100 text-xs font-semibold text-lime-800">
                        {initials(m)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <b className="block truncate text-sm font-semibold text-slate-900">
                        {fullName(m)}
                      </b>
                      <small className="block truncate text-xs text-slate-500">
                        PM-{m.id.slice(0, 8).toUpperCase()} ·{" "}
                        {m.addresses.residentialAddress.city},{" "}
                        {m.addresses.residentialAddress.state} ·{" "}
                        {timeAgo(m.createdAt)}
                      </small>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2 pl-12 sm:pl-0">
                    <span
                      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${meta.pill}`}
                    >
                      <span className={`h-1.5 w-1.5 rounded-full ${meta.dot}`} />
                      {meta.label}
                    </span>
                    <ChevronRight size={16} className="text-slate-400" />
                  </div>
                </button>
              );
            })}
            {recentMembers.length === 0 && (
              <div className="p-8 text-center text-sm text-slate-500">
                No recent registrations.
              </div>
            )}
          </div>
        </section>

        {/* Right column — stacks below lg */}
        <div className="space-y-4 lg:space-y-5">
          {/* Recent activity chart */}
          <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-base font-bold text-slate-900">
                  Recent activity
                </h2>
                <p className="mt-0.5 text-sm text-slate-500">
                  Your submissions this week
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                This week
              </span>
            </div>

            <div className="mt-5 flex items-end justify-between gap-1 sm:gap-2">
              {["M", "T", "W", "Today", "F", "S", "S"].map((day, i) => (
                <div
                  key={i}
                  className="flex flex-1 flex-col items-center gap-2"
                >
                  <span className="text-[10px] font-semibold tabular-nums text-slate-500">
                    0
                  </span>
                  <div
                    className={`h-1 w-full rounded-full ${
                      day === "Today" ? "bg-emerald-500" : "bg-slate-200"
                    }`}
                  />
                  <span
                    className={`truncate text-[10px] font-medium ${
                      day === "Today" ? "text-emerald-600" : "text-slate-500"
                    }`}
                  >
                    {day}
                  </span>
                </div>
              ))}
            </div>

            {!hasDailyData && (
              <div className="mt-5 rounded-xl bg-slate-50 p-4">
                <b className="block text-sm font-semibold text-slate-900">
                  No registrations yet this week
                </b>
                <p className="mt-1 text-xs leading-5 text-slate-500">
                  Members you register from Monday to Sunday will show here and
                  count toward your target.
                </p>
                <button
                  onClick={() => router.push("/spaces/members")}
                  className="mt-2 inline-block text-sm font-semibold text-emerald-600 hover:underline"
                >
                  Register a member →
                </button>
              </div>
            )}
          </section>

          {/* Needs attention */}
          <section className="rounded-xl border border-slate-200 bg-white p-4 sm:p-5">
            <div className="flex items-center gap-2">
              <h2 className="text-base font-bold text-slate-900">
                Needs attention
              </h2>
              <span className="inline-flex h-6 min-w-6 items-center justify-center rounded-full bg-orange-100 px-2 text-xs font-semibold text-orange-700">
                {needsAttention.length}
              </span>
            </div>
            <p className="mt-0.5 text-sm text-slate-500">
              Returned by the review team. Fix and resubmit.
            </p>

            <div className="mt-4 divide-y divide-slate-100">
              {needsAttention.length === 0 ? (
                <p className="py-4 text-sm text-slate-500">
                  No members need attention.
                </p>
              ) : (
                needsAttention.map((m) => (
                  <div
                    key={m.id}
                    className="flex items-center justify-between gap-3 py-3"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar className="h-9 w-9 shrink-0">
                        {m.personalInformation.image ? (
                          <AvatarImage
                            src={m.personalInformation.image}
                            alt={fullName(m)}
                          />
                        ) : null}
                        <AvatarFallback className="bg-orange-100 text-xs font-semibold text-orange-800">
                          {initials(m)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <b className="block truncate text-sm font-semibold text-slate-900">
                          {fullName(m)}
                        </b>
                        <small className="block truncate text-xs text-orange-600">
                          {m.rejectReason || "Needs review"}
                        </small>
                      </div>
                    </div>
                    <button
                      onClick={() => router.push(`/spaces/members/${m.id}`)}
                      className="shrink-0 text-sm font-semibold text-emerald-600 hover:underline"
                    >
                      Fix
                    </button>
                  </div>
                ))
              )}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}