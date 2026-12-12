"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useQuery } from "@tanstack/react-query";

import { getProfile, User } from "@/collection/auth";
import { clearSession, getUserSession } from "@/collection";
import { hasPortalAccess } from "@/lib/navigation";
import { toast } from "@/components/ui/toast";

/**
 * Enforces the portal-wide role allowlist.
 * - Redirects in a background effect once an unauthorized profile is known.
 * - Uses the session cache while the fresh profile is loading.
 */
export function RoleGuard({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const redirectedRef = useRef<string | null>(null);

  const { data: profileRes } = useQuery({
    queryKey: ["auth", "profile"],
    queryFn: getProfile,
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  const cached = getUserSession<User>();
  const user: User | null = profileRes?.data ?? cached;

  useEffect(() => {
    if (!user) return;
    if (hasPortalAccess(user.role)) return;

    if (redirectedRef.current === user.id) return;
    redirectedRef.current = user.id;

    clearSession();
    toast.add({
      type: "error",
      title: "Access denied",
      description: "You are not authorized to access this portal.",
    });
    router.replace("/");
  }, [user, router]);

  if (user && !hasPortalAccess(user.role)) return null;

  return <>{children}</>;
}