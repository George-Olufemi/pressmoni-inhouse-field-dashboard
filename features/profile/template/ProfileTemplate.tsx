"use client";

import { useEffect, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import {
  Bell,
  ChevronRight,
  Globe,
  HelpCircle,
  Loader2,
  Lock,
  LogOut,
  WifiOff,
  Camera,
} from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { toast } from "@/components/ui/toast";

import { getProfile, logout, User } from "@/collection/auth";
import { getUserSession, clearSession } from "@/collection";

// --- helpers ---

function initials(first?: string, last?: string) {
  return (
    `${first?.[0] ?? ""}${last?.[0] ?? ""}`.toUpperCase() || "?"
  );
}

function formatJoined(iso: string | null) {
  if (!iso) return "—";
  return new Date(iso).toLocaleDateString(undefined, {
    month: "short",
    year: "numeric",
  });
}

function roleLabel(role?: string) {
  if (!role) return "Member";
  return role
    .replace(/[-_]/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatLocation(state?: string | null, city?: string | null) {
  const parts = [city, state].filter(Boolean);
  return parts.length ? parts.join(", ") : "—";
}

// --- sub-components ---

function SettingRow({
  icon: Icon,
  title,
  description,
  onClick,
  right,
}: {
  icon: React.ComponentType<{ size?: number }>;
  title: string;
  description?: string;
  onClick?: () => void;
  right?: React.ReactNode;
}) {
  const Wrapper = onClick ? "button" : "div";
  return (
    <Wrapper
      onClick={onClick}
      className={`flex w-full items-center gap-3 py-3 text-left ${
        onClick ? "cursor-pointer hover:bg-slate-50/60" : ""
      }`}
    >
      <span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-lime-100 text-lime-700">
        <Icon size={18} />
      </span>
      <div className="min-w-0 flex-1">
        <b className="block text-sm font-semibold text-slate-900">{title}</b>
        {description && (
          <small className="block text-xs text-slate-500">
            {description}
          </small>
        )}
      </div>
      {right !== undefined ? (
        <div className="shrink-0">{right}</div>
      ) : onClick ? (
        <ChevronRight size={16} className="shrink-0 text-slate-400" />
      ) : null}
    </Wrapper>
  );
}

// --- page ---

export default function ProfileTemplate() {
  const router = useRouter();
  const queryClient = useQueryClient();

  const [cachedUser, setCachedUser] = useState<User | null>(null);
  const [notifications, setNotifications] = useState(true);
  const [offlineMode, setOfflineMode] = useState(true);

  useEffect(() => {
    setCachedUser(getUserSession<User>());
  }, []);

  const { data, isLoading, isError, error, refetch } = useQuery({
    queryKey: ["auth", "profile"],
    queryFn: getProfile,
    staleTime: 0,
    refetchOnMount: "always",
  });

  const user: User | null = data?.data ?? cachedUser;

  const logoutMutation = useMutation({
    mutationFn: logout,
    onSuccess: () => {
      clearSession();
      queryClient.clear();
      toast.add({
        title: "Signed out",
        description: "You have signed out successfully.",
      });
      router.push("/");
    },
    onError: (err: Error) => {
      // Still clear local session even if the server call fails
      clearSession();
      queryClient.clear();
      toast.add({
        title: "Signed out locally",
        description: err.message,
      });
      router.push("/");
    },
  });

  if (isLoading && !cachedUser) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" /> Loading profile…
      </div>
    );
  }

  if (isError || !user) {
    return (
      <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-sm text-slate-500">
          Unable to load your profile.
        </p>
        <p className="text-xs text-slate-400">{error?.message}</p>
        <Button variant="outline" size="sm" onClick={() => refetch()}>
          Retry
        </Button>
      </div>
    );
  }

  const fullName = `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim();
  const location = formatLocation(user.state, user.city);
  const device = "—";

  return (
    <div className="space-y-5">
      {/* Header */}
      <section>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          My profile
        </h1>
        <p className="mt-1 text-sm text-slate-500">
          Your account details and app preferences
        </p>
      </section>

      {/* Hero */}
      <section className="relative overflow-hidden rounded-2xl bg-[#063d33] p-5 text-white sm:p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <Avatar className="h-16 w-16 border-2 border-lime-300 sm:h-20 sm:w-20">
              {user.image ? (
                <AvatarImage src={user.image} alt={fullName} />
              ) : null}
              <AvatarFallback className="bg-lime-400 text-lg font-bold text-slate-900 sm:text-xl">
                {initials(user.firstName, user.lastName)}
              </AvatarFallback>
            </Avatar>
            <div className="min-w-0">
              <h2 className="text-xl font-bold text-white sm:text-2xl">
                {fullName}
              </h2>
              <p className="mt-0.5 text-sm text-slate-300">
                {roleLabel(user.role)} · PM-FLD-{user.id.slice(0, 3).toUpperCase()}
              </p>
              <div className="mt-2 flex flex-wrap items-center gap-2">
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white">
                  {location}
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white">
                  Joined {formatJoined(user.createdAt)}
                </span>
                <span className="rounded-full bg-white/10 px-2.5 py-1 text-xs font-medium text-white">
                  {user.isBlocked ? "Blocked" : "Active"}
                </span>
              </div>
            </div>
          </div>

          {/* <Button
            variant="outline"
            className="w-fit gap-2 border-white/20 bg-white/10 text-white hover:bg-white/20"
          >
            <Camera size={15} /> Change photo
          </Button> */}
        </div>
      </section>

      {/* Two columns */}
      <div className="grid gap-4 lg:grid-cols-[1.4fr_1fr] lg:gap-5">
        {/* Account details */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h3 className="text-base font-bold text-slate-900">
            Account details
          </h3>
          <div className="mt-4 grid gap-5 sm:grid-cols-2">
            <DetailField label="Work email" value={user.email} />
            <DetailField label="Phone" value={user.phoneNumber} />
            <DetailField
              label="Officer ID"
              value={`PM-FLD-${user.id.slice(0, 3).toUpperCase()}`}
            />
            <DetailField label="Supervisor" value="—" />
            <DetailField label="Assigned area" value={location} />
            <DetailField label="Device" value={device} />
          </div>
        </section>

        {/* Settings */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <h3 className="text-base font-bold text-slate-900">Settings</h3>
          <div className="mt-2 divide-y divide-slate-100">
            <SettingRow
              icon={Lock}
              title="Change password"
              description="Last changed recently"
              onClick={() =>
                toast.add({
                  title: "Coming soon",
                  description: "Password change will open in a follow-up.",
                })
              }
            />
            <SettingRow
              icon={Bell}
              title="Notifications"
              description="Review updates and reminders"
              right={
                <Switch
                  checked={notifications}
                  onCheckedChange={setNotifications}
                />
              }
            />
            <SettingRow
              icon={WifiOff}
              title="Offline mode"
              description="Save registrations when there's no network"
              right={
                <Switch
                  checked={offlineMode}
                  onCheckedChange={setOfflineMode}
                />
              }
            />
            <SettingRow
              icon={Globe}
              title="Language"
              description="English"
              onClick={() =>
                toast.add({
                  title: "Coming soon",
                  description: "Language picker will open in a follow-up.",
                })
              }
            />
            <SettingRow
              icon={HelpCircle}
              title="Help & support"
              description="Guides, FAQs and contact"
              onClick={() =>
                toast.add({
                  title: "Coming soon",
                  description: "Support page will open in a follow-up.",
                })
              }
            />
          </div>

          <button
            onClick={() => logoutMutation.mutate()}
            disabled={logoutMutation.isPending}
            className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-rose-50 py-3 text-sm font-semibold text-rose-600 transition hover:bg-rose-100 disabled:opacity-60"
          >
            {logoutMutation.isPending ? (
              <Loader2 size={15} className="animate-spin" />
            ) : (
              <LogOut size={15} />
            )}
            {logoutMutation.isPending ? "Signing out…" : "Log out"}
          </button>
        </section>
      </div>
    </div>
  );
}

function DetailField({ label, value }: { label: string; value: string | null }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
        {label}
      </p>
      <p className="mt-1 wrap-break-words text-sm font-medium text-slate-900">
        {value || "—"}
      </p>
    </div>
  );
}