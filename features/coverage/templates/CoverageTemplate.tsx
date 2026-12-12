"use client";

import { useMemo, useState } from "react";
import dynamic from "next/dynamic";
import { useQuery } from "@tanstack/react-query";
import {
  AlertCircle,
  CalendarDays,
  Compass,
  Loader2,
  LocateFixed,
  MapPin,
  ShieldCheck,
  Users,
} from "lucide-react";

import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";

import { getAllMembersWithCoordinates } from "@/collection/coverage";

import type { MapPoint } from "../molecules/MembersMap";

// Leaflet touches `window`, so it must only render on the client.
const MembersMap = dynamic(() => import("../molecules/MembersMap"), {
  ssr: false,
  loading: () => (
    <div className="flex h-130 items-center justify-center text-sm text-slate-500">
      <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Loading map…
    </div>
  ),
});

// --- types ---

type Geo = { latitude: number; longitude: number };

type ApprovedByUser = {
  id: string;
  firstName: string;
  lastName: string;
  email: string;
} | null;

type FieldOpsMember = {
  id: string;
  personalInformation: {
    firstName: string;
    lastName: string;
    middleName?: string;
    employerOrBusinessName: string;
  };
  addresses: {
    businessAddress: {
      city: string;
      state: string;
      address: string;
      location?: Geo;
    };
  };
  isApproved: boolean;
  status: string;
  approvedByUser: ApprovedByUser;
};

type FieldOpsResponse = {
  success: boolean;
  message: string;
  data: {
    members: FieldOpsMember[];
  };
};

type Community = {
  key: string;
  name: string;
  state: string;
  members: number;
  verified: number;
  needsAttention: number;
  coverage: number;
  tone: "green" | "yellow";
};

const TOTAL_PLANNED = 180;

// --- helpers ---

function fullName(m: FieldOpsMember) {
  const p = m.personalInformation;
  return [p.firstName, p.middleName, p.lastName].filter(Boolean).join(" ");
}

function statusLabel(status: string) {
  return status.replace(/[-_]/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());
}

function regionOf(m: FieldOpsMember) {
  const b = m.addresses?.businessAddress;
  return {
    state: b?.state?.trim() || "Unknown state",
    city: b?.city?.trim() || "Unknown area",
  };
}

function communityKey(city: string, state: string) {
  return `${city}|${state}`;
}

function initials(first?: string, last?: string) {
  return (
    `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase() || "?"
  );
}

// --- primitives ---

function CoverageBar({ value }: { value: number }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-1.5 w-full max-w-35 overflow-hidden rounded-full bg-slate-100">
        <div
          className="h-full rounded-full bg-teal-900"
          style={{ width: `${value}%` }}
        />
      </div>
      <span className="w-9 shrink-0 text-right text-sm font-semibold tabular-nums text-slate-700">
        {value}%
      </span>
    </div>
  );
}

// --- page ---

export default function CoverageTemplate() {
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const { data, isLoading, isError, error, refetch } = useQuery<
    FieldOpsResponse,
    Error
  >({
    queryKey: ["field-ops", "members"],
    queryFn: getAllMembersWithCoordinates,
    staleTime: 0,
    refetchOnMount: "always",
  });

  const members = data?.data?.members ?? [];

  const mapMembers = useMemo(
    () =>
      members.filter(
        (m) =>
          m.addresses?.businessAddress?.location?.latitude != null &&
          m.addresses?.businessAddress?.location?.longitude != null,
      ),
    [members],
  );

  const communities = useMemo<Community[]>(() => {
    const map = new Map<string, Community>();
    for (const m of members) {
      const { city, state } = regionOf(m);
      const key = communityKey(city, state);
      let c = map.get(key);
      if (!c) {
        c = {
          key,
          name: city,
          state,
          members: 0,
          verified: 0,
          needsAttention: 0,
          coverage: 0,
          tone: "yellow",
        };
        map.set(key, c);
      }
      c.members++;
      const s = m.status?.toLowerCase();
      if (m.isApproved || s === "approved") c.verified++;
      if (s === "pending" || s === "under-review" || s === "rejected") {
        c.needsAttention++;
      }
    }
    return [...map.values()]
      .map((c) => {
        const coverage = c.members
          ? Math.round((c.verified / c.members) * 100)
          : 0;
        return {
          ...c,
          coverage,
          tone: coverage >= 65 ? "green" : "yellow",
        } as Community;
      })
      .sort((a, b) => b.members - a.members);
  }, [members]);

  const mapPoints = useMemo<MapPoint[]>(
    () =>
      mapMembers.map((m) => {
        const { city, state } = regionOf(m);
        const b = m.addresses.businessAddress;
        return {
          id: m.id,
          name: fullName(m),
          business: m.personalInformation.employerOrBusinessName,
          address: `${b.address}, ${b.city}`,
          status: statusLabel(m.status),
          lat: b.location!.latitude,
          lng: b.location!.longitude,
          highlighted:
            !selectedKey || communityKey(city, state) === selectedKey,
        };
      }),
    [mapMembers, selectedKey],
  );

  const focusPoints = useMemo<[number, number][]>(
    () => mapPoints.filter((p) => p.highlighted).map((p) => [p.lat, p.lng]),
    [mapPoints],
  );

  const selectedCommunity = communities.find((c) => c.key === selectedKey);

  const stateCount = new Set(communities.map((c) => c.state)).size;
  const areaTitle =
    stateCount === 1 ? communities[0].state : `${stateCount} states`;

  const registered = members.length;
  const coveragePct = Math.min(
    100,
    Math.round((registered / TOTAL_PLANNED) * 100),
  );
  const unmappedCount = registered - mapMembers.length;

  // Approver who has signed off the most members in this coverage area.
  const topApprover = useMemo(() => {
    const counts = new Map<
      string,
      { user: NonNullable<ApprovedByUser>; count: number }
    >();
    for (const m of members) {
      if (!m.isApproved || !m.approvedByUser) continue;
      const u = m.approvedByUser;
      const existing = counts.get(u.id);
      if (existing) existing.count++;
      else counts.set(u.id, { user: u, count: 1 });
    }
    return [...counts.values()].sort((a, b) => b.count - a.count)[0] ?? null;
  }, [members]);

  return (
    <div className="space-y-5">
      {/* Header */}
      <section>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          My coverage
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Your assigned area, communities and registration progress
        </p>
      </section>

      {isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-200 bg-white p-16 text-sm text-slate-500">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading coverage…
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white p-16 text-center">
          <AlertCircle className="h-6 w-6 text-destructive" />
          <p className="text-sm text-slate-500">Unable to load coverage.</p>
          <p className="text-xs text-slate-400">{error?.message}</p>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            Retry
          </Button>
        </div>
      ) : (
        <>
          {/* Map + side stats */}
          <section className="grid gap-4 lg:grid-cols-[1.8fr_1fr] lg:gap-5">
            {/* Map card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-lg font-bold text-slate-900">
                    {communities.length ? areaTitle : "No area yet"}
                  </h2>
                  <p className="mt-0.5 text-sm text-slate-500">
                    {communities.length} communit
                    {communities.length !== 1 ? "ies" : "y"} ·{" "}
                    {mapMembers.length} mapped
                    {unmappedCount > 0
                      ? ` · ${unmappedCount} without coordinates`
                      : ""}
                  </p>
                </div>
                {selectedCommunity ? (
                  <button
                    onClick={() => setSelectedKey(null)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-full bg-lime-100 px-3 py-1 text-xs font-semibold text-lime-800 hover:bg-lime-200"
                  >
                    <Compass size={12} /> {selectedCommunity.name} · Show all
                  </button>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-lime-100 px-3 py-1 text-xs font-semibold text-lime-800">
                    <Compass size={12} /> All communities
                  </span>
                )}
              </div>

              {/* One map, every pin */}
              <div className="relative mt-4 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
                {mapMembers.length === 0 ? (
                  <div className="flex h-130 items-center justify-center p-6 text-center text-sm text-slate-500">
                    No business address coordinates available to plot.
                  </div>
                ) : (
                  <>
                    <MembersMap points={mapPoints} focus={focusPoints} />
                    <button
                      onClick={() => setSelectedKey(null)}
                      className="absolute bottom-6 right-3 z-1000 grid h-8 w-8 place-items-center rounded-lg bg-white text-slate-700 shadow ring-1 ring-slate-200 hover:bg-slate-50"
                      aria-label="Show all locations"
                    >
                      <LocateFixed size={14} />
                    </button>
                  </>
                )}
              </div>
            </div>

            {/* Right column */}
            <div className="flex flex-col gap-4 lg:h-full lg:gap-5">
              {/* Members card */}
              <div className="flex flex-1 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-lime-100 text-lime-700">
                    <Users size={18} />
                  </span>
                </div>
                <div className="mt-4">
                  <b className="block text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl">
                    {registered}
                  </b>
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    Members in your area
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    Registered by you
                  </p>
                </div>
              </div>

              {/* Coverage card */}
              <div className="flex flex-1 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-lime-100 text-lime-700">
                    <CalendarDays size={18} />
                  </span>
                </div>
                <div className="mt-4">
                  <b className="block text-2xl font-bold tabular-nums text-slate-900 sm:text-3xl">
                    {coveragePct}%
                  </b>
                  <p className="mt-2 text-sm font-semibold text-slate-900">
                    Target coverage
                  </p>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {registered} of {TOTAL_PLANNED} households planned
                  </p>
                </div>
              </div>

              {/* Approvals card — replaces Area supervisor */}
              <div className="flex flex-1 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="text-sm font-semibold text-slate-900">
                    Approvals in this area
                  </h3>
                  <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-lime-100 text-lime-700">
                    <ShieldCheck size={18} />
                  </span>
                </div>

                {topApprover ? (
                  <div className="mt-4">
                    <div className="flex items-center gap-3">
                      <Avatar className="h-10 w-10">
                        <AvatarFallback className="bg-slate-200 text-xs font-semibold text-slate-700">
                          {initials(
                            topApprover.user.firstName,
                            topApprover.user.lastName,
                          )}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0">
                        <b className="block truncate text-sm font-semibold text-slate-900">
                          {topApprover.user.firstName}{" "}
                          {topApprover.user.lastName}
                        </b>
                        <small className="block truncate text-xs text-slate-500">
                          {topApprover.user.email}
                        </small>
                      </div>
                    </div>
                    <p className="mt-3 text-xs text-slate-500">
                      Signed off{" "}
                      <b className="text-slate-900">
                        {topApprover.count}
                      </b>{" "}
                      of {registered} member
                      {registered !== 1 ? "s" : ""} in this area
                    </p>
                  </div>
                ) : (
                  <p className="mt-4 text-sm text-slate-500">
                    No approvals have been recorded yet.
                  </p>
                )}
              </div>
            </div>
          </section>

          {/* Communities table */}
          <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
            <div className="border-b border-slate-100 p-4 sm:p-5">
              <h2 className="text-base font-bold text-slate-900">
                Communities
              </h2>
              <p className="mt-0.5 text-xs text-slate-500">
                Click a community to focus it on the map.
              </p>
            </div>

            {communities.length === 0 ? (
              <div className="p-12 text-center text-sm text-slate-500">
                No members registered yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-160">
                  <thead>
                    <tr className="bg-slate-50/70">
                      {[
                        "Community",
                        "Members",
                        "Verified",
                        "Needs attention",
                        "Coverage",
                      ].map((h) => (
                        <th
                          key={h}
                          className="px-4 py-3 text-left text-[10px] font-bold uppercase tracking-wider text-slate-500 sm:px-6"
                        >
                          {h}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {communities.map((c) => {
                      const dot =
                        c.tone === "yellow" ? "bg-amber-500" : "bg-lime-500";
                      const active = selectedKey === c.key;
                      return (
                        <tr
                          key={c.key}
                          onClick={() =>
                            setSelectedKey(active ? null : c.key)
                          }
                          className={`cursor-pointer border-b border-slate-50 last:border-b-0 ${
                            active
                              ? "bg-emerald-50/70"
                              : "hover:bg-slate-50/50"
                          }`}
                        >
                          <td className="px-4 py-4 sm:px-6">
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-2 w-2 rounded-full ${dot}`}
                              />
                              <div className="min-w-0">
                                <b className="block text-sm font-semibold text-slate-900">
                                  {c.name}
                                </b>
                                <small className="block text-xs text-slate-500">
                                  <MapPin
                                    size={10}
                                    className="mr-0.5 inline text-emerald-600"
                                  />
                                  {c.state}
                                </small>
                              </div>
                            </div>
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-700 sm:px-6">
                            {c.members}
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-700 sm:px-6">
                            {c.verified}
                          </td>
                          <td className="px-4 py-4 text-sm text-slate-700 sm:px-6">
                            {c.needsAttention}
                          </td>
                          <td className="px-4 py-4 sm:px-6">
                            <CoverageBar value={c.coverage} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
}