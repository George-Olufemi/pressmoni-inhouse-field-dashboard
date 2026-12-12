import { Suspense } from "react";

// component
import AppBar from "@/components/shared/Appbar";

// RBAC
import { RoleGuard } from "@/components/shared/Roleguard";

// Opt this segment out of instant-navigation validation.
// The guard is a client component that only redirects in a background
// effect after the profile resolves — there is no meaningful
// prerenderable shell, and validation is not useful here.
export const instant = false;

export default function BackofficeLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <Suspense
        fallback={
          <div className="fixed inset-x-0 top-0 z-50 h-17.5 border-b border-slate-200 bg-white" />
        }
      >
        <AppBar />
      </Suspense>
      <main className="mx-auto max-w-[1600px] px-4 pb-16 pt-37 lg:px-8">
        <Suspense fallback={null}>
          <RoleGuard>{children}</RoleGuard>
        </Suspense>
      </main>
    </div>
  );
}
