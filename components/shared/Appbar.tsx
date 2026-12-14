"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useQuery, useQueryClient } from "@tanstack/react-query";

import logo from "@/assets/pressmoni-text.png";

import { nav, navForRole } from "@/lib/navigation";

import { getProfile, logout, User } from "@/collection/auth";
import {
  clearSession,
  getUserSession,
  saveSession,
  TOKEN_KEY,
} from "@/collection";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "@/components/ui/toast";
import {
  Menu,
  Search,
  LogOut,
  LayoutDashboard,
  Users,
  Loader2,
  UserRoundPlus,
  Map,
  UserCog,
  CircleDollarSign,
  HandCoins,
} from "lucide-react";

const icons: Record<
  string,
  React.ComponentType<{ size?: number; className?: string }>
> = {
  overview: LayoutDashboard,
  register: UserRoundPlus,
  members: Users,
  payments: CircleDollarSign,
  commission: HandCoins,
  coverage: Map,
  profile: UserCog,
};

function AppBarContent() {
  const router = useRouter();
  const pathname = usePathname();
  const queryClient = useQueryClient();

  const [cachedUser, setCachedUser] = useState<User | null>(null);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    setCachedUser(getUserSession<User>());
  }, []);

  const { data: profileRes } = useQuery({
    queryKey: ["auth", "profile"],
    queryFn: getProfile,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  useEffect(() => {
    if (profileRes?.data) {
      if (typeof window !== "undefined") {
        const token = sessionStorage.getItem(TOKEN_KEY) || "";
        saveSession(token, profileRes.data);
      }
    }
  }, [profileRes?.data]);

  const user: User | null = profileRes?.data || cachedUser;

  const initials = user
    ? `${user.firstName?.[0] ?? ""}${user.lastName?.[0] ?? ""}`.toUpperCase() ||
      "PM"
    : "PM";

  const fullName = user
    ? `${user.firstName ?? ""} ${user.lastName ?? ""}`.trim() || user.email
    : "Administrator";

  const roleName = user?.role ? user.role.replace(/_/g, " ") : "Admin";

  const isActive = (href: string) =>
    pathname === href ||
    (href !== "/spaces" && pathname.startsWith(`${href}/`));

  const visibleNav = navForRole(user?.role);

  const handleSignOut = async () => {
    if (isLoggingOut) return;
    setIsLoggingOut(true);

    try {
      await logout();
    } catch (err: any) {
      console.warn("Server logout notification failed:", err?.message || err);
    } finally {
      clearSession();
      queryClient.clear();
      toast.add({
        type: "success",
        description: "You have signed out successfully.",
      });
      router.push("/");
      setIsLoggingOut(false);
    }
  };

  return (
    <>
      <header className="fixed inset-x-0 top-0 z-50 flex h-17.5 items-center gap-3 border-b border-slate-200 bg-white px-4 lg:px-8">
        <button className="text-slate-700 lg:hidden">
          <Menu size={20} />
        </button>
        <Image
          height={200}
          width={200}
          alt="Pressmoni Logo"
          src={logo}
          priority
        />
        <button className="hidden h-11 min-w-48 flex-col items-start rounded-lg border border-slate-200 bg-slate-50 px-5 py-1.5 md:flex">
          <small className="text-[9px] uppercase text-slate-500">
            Active facility
          </small>
          <b className="text-xs">Pressmoni HQ · Abak, Akwa Ibom</b>
        </button>

        <label className="ml-2 hidden h-10 max-w-md flex-1 items-center gap-2 rounded-lg bg-slate-100 px-3 text-slate-400 xl:flex">
          <Search size={16} />
          <input
            className="min-w-0 flex-1 bg-transparent text-sm outline-none"
            placeholder="Quick jump to employee, member or action…"
          />
          <kbd className="rounded border border-slate-200 bg-white px-1.5 text-[10px]">
            ⌘ K
          </kbd>
        </label>

        <div className="ml-auto flex items-center gap-3">
          <span className="hidden items-center gap-2 text-xs font-semibold text-slate-600 2xl:flex">
            <i className="h-2 w-2 rounded-full bg-emerald-500 ring-4 ring-emerald-50" />
            Online - All Synced
          </span>

          <Avatar className="h-9 w-9">
            {user?.image ? (
              <AvatarImage src={user.image} alt={fullName} />
            ) : null}
            <AvatarFallback className="bg-emerald-700 text-xs font-semibold text-white">
              {initials}
            </AvatarFallback>
          </Avatar>

          <div className="hidden text-left lg:block">
            <b className="block text-xs capitalize text-slate-800">
              {fullName}
            </b>
            <small className="block text-[10px] capitalize text-slate-500">
              {roleName}
            </small>
          </div>
        </div>
      </header>

      <nav className="fixed inset-x-0 top-17.5 z-40 border-b border-slate-200 bg-white px-4 lg:px-8">
        <div className="flex h-12 items-stretch overflow-x-auto">
          {visibleNav.map((item) => {
            const Icon = icons[item.id];
            return (
              <Link
                key={item.id}
                href={item.href}
                className={`flex shrink-0 items-center gap-2 border-b-2 px-2 text-sm font-medium lg:mr-5 ${
                  isActive(item.href)
                    ? "border-emerald-700 text-emerald-700"
                    : "border-transparent text-slate-600 hover:text-slate-950"
                }`}
              >
                {Icon && <Icon size={16} />}
                <span>{item.label}</span>
              </Link>
            );
          })}

          <button
            type="button"
            onClick={handleSignOut}
            disabled={isLoggingOut}
            className="ml-auto flex items-center gap-2 text-sm text-slate-500 transition hover:text-slate-800 disabled:opacity-50 cursor-pointer"
          >
            {isLoggingOut ? (
              <Loader2 size={16} className="animate-spin text-slate-600" />
            ) : (
              <LogOut size={16} />
            )}
            <span>{isLoggingOut ? "Signing out…" : "Sign out"}</span>
          </button>
        </div>
      </nav>
    </>
  );
}

export default function AppBar() {
  return <AppBarContent />;
}
