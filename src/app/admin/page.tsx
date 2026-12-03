import { Suspense } from "react";
import type { Metadata } from "next";
import { SurfaceCard } from "@/components/ui";
import {
  AdminOverview,
  getAdminDashboardData,
  type AdminDashboardStats,
} from "@/features/staff";
import { requirePermission } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Admin Overview",
};

async function AdminOverviewContent() {
  const [user, supabase] = await Promise.all([
    requirePermission("admin:dashboard"),
    createSupabaseServerClient(),
  ]);

  if (!supabase) {
    return (
      <SurfaceCard className="text-sm text-rose-700">
        Supabase environment variables are not configured.
      </SurfaceCard>
    );
  }

  let stats: AdminDashboardStats | null = null;
  let loadError: string | null = null;

  try {
    stats = await getAdminDashboardData(supabase, user.role);
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : "Ensure Phase 3 database migrations have been applied.";
  }

  if (loadError || !stats) {
    return (
      <SurfaceCard className="space-y-2 border-amber-200 bg-amber-50/50 text-sm text-amber-900">
        <p className="font-semibold">Unable to load Admin overview.</p>
        <p className="text-xs">{loadError}</p>
      </SurfaceCard>
    );
  }

  return <AdminOverview stats={stats} actorRole={user.role} />;
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-violet-100 bg-white p-6 text-sm text-slate-600">
          Loading Admin workspace...
        </div>
      }
    >
      <AdminOverviewContent />
    </Suspense>
  );
}
