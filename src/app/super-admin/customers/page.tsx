import { Suspense } from "react";
import type { Metadata } from "next";
import { SurfaceCard } from "@/components/ui";
import {
  CustomerManagementConsole,
  listManagedCustomers,
  type AdminCustomerRecord,
} from "@/features/customers";
import { requirePermission } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Super Admin · Customers",
};

async function SuperAdminCustomersContent() {
  const [user, supabase] = await Promise.all([
    requirePermission("customers:view"),
    createSupabaseServerClient(),
  ]);

  if (!supabase) {
    return (
      <SurfaceCard className="text-sm text-rose-700">
        Supabase environment variables are not configured.
      </SurfaceCard>
    );
  }

  let customers: AdminCustomerRecord[] | null = null;
  let loadError: string | null = null;

  try {
    customers = await listManagedCustomers(supabase, user.role);
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : "Ensure Phase 3 database migrations have been applied.";
  }

  if (loadError || !customers) {
    return (
      <SurfaceCard className="space-y-2 border-amber-200 bg-amber-50/50 text-sm text-amber-900">
        <p className="font-semibold">Unable to load customers.</p>
        <p className="text-xs">{loadError}</p>
      </SurfaceCard>
    );
  }

  return (
    <CustomerManagementConsole
      initialCustomers={customers}
      canManageStatus={hasPermission(user.role, "customers:manage_status")}
      canManagePackage={hasPermission(user.role, "customers:manage_package")}
      portalLabel="Super Admin"
    />
  );
}

export default function SuperAdminCustomersPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-violet-100 bg-white p-6 text-sm text-slate-600">
          Loading customers...
        </div>
      }
    >
      <SuperAdminCustomersContent />
    </Suspense>
  );
}
