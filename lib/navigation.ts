export type NavItem = {
  id: string;
  label: string;
  href: string;
};

export const nav: NavItem[] = [
  { id: "overview", label: "Overview", href: "/spaces" },
  { id: "register", label: "Register new member", href: "/spaces/register" },
  { id: "members", label: "Members", href: "/spaces/members" },
  { id: "payments", label: "Payments", href: "/spaces/payments" },
  { id: "commission", label: "Commission", href: "/spaces/commission" },
  { id: "coverage", label: "My Coverage", href: "/spaces/coverage" },
  { id: "profile", label: "Profile", href: "/spaces/profile" },
];

export const PORTAL_ACCESS_ROLES = new Set([
  "field-officer",
  "field-agent",
  "superadmin",
  "tech",
  "manager",
  "customer-service",
  "credit-officer",
  "receptionist",
]);

export function normaliseRole(role: string | undefined | null): string {
  return (role ?? "").toLowerCase().trim().replace(/\s+/g, "-");
}

/**
 * Check if a role is allowed to view a given path.
 * Uses exact match OR prefix match (so /backoffice/employees/123 is allowed
 * when /backoffice/employees is in the list).
 */
export function hasPortalAccess(role: string | undefined | null): boolean {
  return PORTAL_ACCESS_ROLES.has(normaliseRole(role));
}

/**
 * Show the portal navigation only to users allowed into the portal.
 */
export function navForRole(role: string | undefined | null): NavItem[] {
  return hasPortalAccess(role) ? nav : [];
}
