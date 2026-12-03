import { Suspense } from "react";
import type { Metadata } from "next";
import { SurfaceCard } from "@/components/ui";
import {
  listStaffMembers,
  StaffManagementConsole,
  type StaffMemberContract,
} from "@/features/staff";
import { requirePermission } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Super Admin · Staff",
};

async function SuperAdminStaffContent() {
  const [user, supabase] = await Promise.all([
    requirePermission("staff:view"),
    createSupabaseServerClient(),
  ]);

  if (!supabase) {
    return (
      <SurfaceCard className="text-sm text-rose-700">
        Supabase environment variables are not configured.
      </SurfaceCard>
    );
  }

  let staff: StaffMemberContract[] | null = null;
  let loadError: string | null = null;

  try {
    staff = await listStaffMembers(supabase, user.role);
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : "Ensure Phase 3 database migrations have been applied.";
  }

  if (loadError || !staff) {
    return (
      <SurfaceCard className="space-y-2 border-amber-200 bg-amber-50/50 text-sm text-amber-900">
        <p className="font-semibold">Unable to load staff directory.</p>
        <p className="text-xs">{loadError}</p>
      </SurfaceCard>
    );
  }

  return (
    <StaffManagementConsole initialStaff={staff} currentUserId={user.id} />
  );
}

export default function SuperAdminStaffPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-violet-100 bg-white p-6 text-sm text-slate-600">
          Loading staff & RBAC directory...
        </div>
      }
    >
      <SuperAdminStaffContent />
    </Suspense>
  );
}
