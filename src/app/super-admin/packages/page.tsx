import { Suspense } from "react";
import type { Metadata } from "next";
import { SurfaceCard } from "@/components/ui";
import {
  listManagedPackages,
  PackageManagementConsole,
  type ManagedPackageConfig,
} from "@/features/packages";
import { requirePermission } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Super Admin · Packages",
};

async function SuperAdminPackagesContent() {
  const [user, supabase] = await Promise.all([
    requirePermission("packages:view"),
    createSupabaseServerClient(),
  ]);

  if (!supabase) {
    return (
      <SurfaceCard className="text-sm text-rose-700">
        Supabase environment variables are not configured.
      </SurfaceCard>
    );
  }

  let packages: ManagedPackageConfig[] | null = null;
  let loadError: string | null = null;

  try {
    packages = await listManagedPackages(supabase, user.role);
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : "Ensure Phase 3 database migrations have been applied.";
  }

  if (loadError || !packages) {
    return (
      <SurfaceCard className="space-y-2 border-amber-200 bg-amber-50/50 text-sm text-amber-900">
        <p className="font-semibold">Unable to load package configurations.</p>
        <p className="text-xs">{loadError}</p>
      </SurfaceCard>
    );
  }

  return (
    <PackageManagementConsole
      initialPackages={packages}
      canManagePackages={hasPermission(user.role, "packages:manage")}
    />
  );
}

export default function SuperAdminPackagesPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-violet-100 bg-white p-6 text-sm text-slate-600">
          Loading package configurations...
        </div>
      }
    >
      <SuperAdminPackagesContent />
    </Suspense>
  );
}
