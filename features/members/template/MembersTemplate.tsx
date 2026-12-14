"use client";

import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Loader2,
  MapPin,
  Search,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";

import { getAllMembers } from "@/collection/members";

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

type MembersResponse = {
  success: boolean;
  message: string;
  data: {
    members: Member[];
    pagination: {
      total: number;
      page: number;
      limit: number;
      totalPages: number;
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

function formatDate(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function registrationId(m: Member) {
  return `PM-${m.id.slice(0, 8).toUpperCase()}`;
}

function statusMeta(m: Member) {
  const s = m.status?.toLowerCase();
  if (s === "approved" || s === "verified")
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
  if (s === "paid")
    return {
      label: "Paid",
      dot: "bg-emerald-500",
      pill: "bg-emerald-50 text-emerald-700 border-emerald-100",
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

type FilterKey =
  | "all"
  | "pending"
  | "awaitingpayment"
  | "paid"
  | "verified"
  | "needs-attention";

const FILTERS: { key: FilterKey; label: string }[] = [
  { key: "all", label: "All" },
  { key: "pending", label: "Pending" },
  { key: "awaitingpayment", label: "Awaiting payment" },
  { key: "paid", label: "Paid" },
  { key: "verified", label: "Verified" },
  { key: "needs-attention", label: "Needs attention" },
];

function matchesFilter(m: Member, filter: FilterKey) {
  const s = (m.status ?? "").toLowerCase().replace(/[-_]/g, "");
  switch (filter) {
    case "all":
      return true;
    case "pending":
      return s === "pending" || s === "underreview" || s === "draft";
    case "awaitingpayment":
      return s === "awaitingpayment" && !m.isPaymentReceived;
    case "paid":
      return m.isPaymentReceived === true;
    case "verified":
      return s === "approved" || s === "verified";
    case "needs-attention":
      return s === "rejected" || s === "cancelled";
    default:
      return true;
  }
}

function matchesCommunity(m: Member, city: string) {
  if (city === "all") return true;
  const target = city.trim().toLowerCase();
  const memberCity = (m.addresses?.residentialAddress?.city ?? "")
    .trim()
    .toLowerCase();
  return memberCity === target;
}

function matchesSearch(m: Member, query: string) {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  const name = fullName(m).toLowerCase();
  const phone = (m.contactInformation.phoneNumber ?? "").toLowerCase();
  const altPhone = (
    m.contactInformation.alternativePhoneNumber ?? ""
  ).toLowerCase();
  const email = (m.contactInformation.email ?? "").toLowerCase();
  const bvn = (m.identificationInformation.bvn ?? "").toLowerCase();
  const nin = (m.identificationInformation.nin ?? "").toLowerCase();
  const reg = registrationId(m).toLowerCase();

  return (
    name.includes(q) ||
    phone.includes(q) ||
    altPhone.includes(q) ||
    email.includes(q) ||
    bvn.includes(q) ||
    nin.includes(q) ||
    reg.includes(q)
  );
}

// --- page ---

export default function MembersTemplate() {
  const router = useRouter();
  const [search, setSearch] = useState("");
  const [community, setCommunity] = useState<string>("all");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [page, setPage] = useState<number>(1);
  const PAGE_SIZE = 8;

  const { data, isLoading, isError, error, refetch } = useQuery<
    MembersResponse,
    Error
  >({
    queryKey: ["members", "all"],
    queryFn: getAllMembers,
    staleTime: 0,
    refetchOnMount: "always",
  });

  const members = data?.data?.members ?? [];

  const communities = useMemo(() => {
    const map = new Map<string, string>();
    members.forEach((m) => {
      const raw = m.addresses?.residentialAddress?.city ?? "";
      const trimmed = raw.trim();
      if (!trimmed) return;
      const key = trimmed.toLowerCase();
      if (!map.has(key)) map.set(key, trimmed);
    });
    return Array.from(map.values()).sort((a, b) => a.localeCompare(b));
  }, [members]);

  const scopedByCommunity = useMemo(
    () => members.filter((m) => matchesCommunity(m, community)),
    [members, community],
  );

  const filtered = useMemo(
    () =>
      scopedByCommunity.filter(
        (m) => matchesFilter(m, filter) && matchesSearch(m, search),
      ),
    [scopedByCommunity, filter, search],
  );

  const counts = useMemo(() => {
    const result: Record<FilterKey, number> = {
      all: scopedByCommunity.length,
      pending: 0,
      awaitingpayment: 0,
      paid: 0,
      verified: 0,
      "needs-attention": 0,
    };
    scopedByCommunity.forEach((m) => {
      (Object.keys(result) as FilterKey[]).forEach((k) => {
        if (k !== "all" && matchesFilter(m, k)) result[k]++;
      });
    });
    return result;
  }, [scopedByCommunity]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageMembers = filtered.slice(
    (safePage - 1) * PAGE_SIZE,
    safePage * PAGE_SIZE,
  );
  const startIdx = filtered.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const endIdx = Math.min(safePage * PAGE_SIZE, filtered.length);

  const resetPage = () => setPage(1);

  return (
    <div className="space-y-5">
      {/* Header */}
      <section className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#003338]">
            Members
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {members.length} member{members.length !== 1 ? "s" : ""}
          </p>
        </div>
        <Button onClick={() => router.push("/spaces/register")}>
          Register new member
        </Button>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <div className="flex items-center gap-3 overflow-x-auto whitespace-nowrap [scrollbar-width:thin]">
          {/* Search */}
          <label className="flex h-10 w-64 shrink-0 items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 text-slate-400 md:w-80 lg:w-96">
            <Search size={16} />
            <input
              className="min-w-0 flex-1 bg-transparent text-sm text-slate-800 outline-none placeholder:text-slate-400"
              placeholder="Search name, phone, ID or BVN"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                resetPage();
              }}
            />
          </label>

          {/* Community */}
          <Select
            value={community}
            onValueChange={(v) => {
              setCommunity(v ?? "all");
              resetPage();
            }}
          >
            <SelectTrigger className="h-10 w-52 shrink-0 gap-2">
              <MapPin size={14} className="text-slate-400" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All communities</SelectItem>
              {communities.map((c) => (
                <SelectItem key={c} value={c}>
                  {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <div className="flex shrink-0 items-center gap-2">
            {FILTERS.map(({ key, label }) => {
              const active = filter === key;
              return (
                <button
                  key={key}
                  onClick={() => {
                    setFilter(key);
                    resetPage();
                  }}
                  className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium transition cursor-pointer ${
                    active
                      ? "border-[#003338] bg-[#003338] text-white"
                      : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                  }`}
                >
                  {label}
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold ${
                      active
                        ? "bg-white/20 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {counts[key]}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {isLoading ? (
          <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" /> Loading members…
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center justify-center gap-3 p-12 text-center">
            <AlertCircle className="h-6 w-6 text-destructive" />
            <p className="text-sm text-slate-500">Unable to load members.</p>
            <p className="text-xs text-slate-400">{error?.message}</p>
            <Button variant="outline" size="sm" onClick={() => refetch()}>
              Retry
            </Button>
          </div>
        ) : pageMembers.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">
            No members match the current filters.
          </div>
        ) : (
          <>
            <Table>
              <TableHeader>
                <TableRow className="bg-slate-50/50 hover:bg-slate-50/50">
                  <TableHead className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Member
                  </TableHead>
                  <TableHead className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Registration ID
                  </TableHead>
                  <TableHead className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Location · Registered
                  </TableHead>
                  <TableHead className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                    Status
                  </TableHead>
                  <TableHead className="w-10" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {pageMembers.map((m) => {
                  const meta = statusMeta(m);
                  const residential = m.addresses?.residentialAddress;
                  return (
                    <TableRow
                      key={m.id}
                      onClick={() => router.push(`/spaces/members/${m.id}`)}
                      className="cursor-pointer hover:bg-slate-50/40"
                    >
                      <TableCell>
                        <div className="flex items-center gap-3">
                          <Avatar className="h-10 w-10">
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
                            <b className="block truncate text-sm font-semibold text-[#003338]">
                              {fullName(m)}
                            </b>
                            <small className="block truncate text-xs text-slate-500">
                              +234{" "}
                              {m.contactInformation.phoneNumber?.replace(
                                /^0/,
                                "",
                              )}
                            </small>
                          </div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <code className="text-sm tabular-nums text-slate-700">
                          {registrationId(m)}
                        </code>
                      </TableCell>
                      <TableCell>
                        <b className="block text-sm font-medium text-slate-800">
                          {residential?.city ?? "—"},{" "}
                          {residential?.state ?? "—"}
                        </b>
                        <small className="block text-xs text-slate-500">
                          {formatDate(m.createdAt)}
                        </small>
                      </TableCell>
                      <TableCell>
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium ${meta.pill}`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${meta.dot}`}
                          />
                          {meta.label}
                        </span>
                      </TableCell>
                      <TableCell className="text-right">
                        <ChevronRight
                          size={16}
                          className="ml-auto text-slate-400"
                        />
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>

            {/* Pagination */}
            <div className="flex flex-col items-center gap-3 border-t border-slate-100 px-6 py-4 sm:flex-row sm:justify-between">
              <p className="text-xs text-slate-500">
                Showing {startIdx}–{endIdx} of {filtered.length} members
              </p>

              <div className="flex items-center gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  disabled={safePage <= 1}
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  aria-label="Previous page"
                >
                  <ChevronLeft size={15} />
                </Button>

                {(() => {
                  const pages: (number | "…")[] = [];
                  const window = 2;
                  const add = (n: number | "…") => pages.push(n);

                  add(1);
                  if (safePage - window > 2) add("…");
                  for (
                    let i = Math.max(2, safePage - window);
                    i <= Math.min(totalPages - 1, safePage + window);
                    i++
                  ) {
                    add(i);
                  }
                  if (safePage + window < totalPages - 1) add("…");
                  if (totalPages > 1) add(totalPages);

                  return pages.map((p, idx) => {
                    if (p === "…") {
                      return (
                        <span
                          key={`gap-${idx}`}
                          className="px-1 text-xs text-slate-400"
                        >
                          …
                        </span>
                      );
                    }
                    const active = p === safePage;
                    return (
                      <button
                        key={p}
                        onClick={() => setPage(p)}
                        className={`h-8 min-w-8 rounded-md px-2 text-xs font-semibold tabular-nums transition ${
                          active
                            ? "bg-[#003338] text-white"
                            : "text-slate-700 hover:bg-slate-100"
                        }`}
                      >
                        {p}
                      </button>
                    );
                  });
                })()}

                <Button
                  variant="outline"
                  size="icon"
                  disabled={safePage >= totalPages}
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  aria-label="Next page"
                >
                  <ChevronRight size={15} />
                </Button>
              </div>
            </div>
          </>
        )}
      </section>
    </div>
  );
}
