import { Suspense } from "react";
import type { Metadata } from "next";
import { ROUTES } from "@/constants";
import { SurfaceCard } from "@/components/ui";
import {
  AdminCardsConsole,
  listAdminDigitalCards,
  type AdminDigitalCardRecord,
} from "@/features/digital-cards";
import { requirePermission } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "Admin · Digital Cards",
};

async function AdminDigitalCardsContent() {
  const [user, supabase] = await Promise.all([
    requirePermission("cards:view", ROUTES.ADMIN),
    createSupabaseServerClient(),
  ]);

  if (!supabase) {
    return (
      <SurfaceCard className="text-sm text-rose-700">
        Supabase environment variables are not configured.
      </SurfaceCard>
    );
  }

  let cards: AdminDigitalCardRecord[] | null = null;
  let loadError: string | null = null;

  try {
    cards = await listAdminDigitalCards(supabase, user.role);
  } catch (err) {
    loadError =
      err instanceof Error
        ? err.message
        : "Ensure Phase 3 database migrations have been applied.";
  }

  if (loadError || !cards) {
    return (
      <SurfaceCard className="space-y-2 border-amber-200 bg-amber-50/50 text-sm text-amber-900">
        <p className="font-semibold">Unable to load digital cards.</p>
        <p className="text-xs">{loadError}</p>
      </SurfaceCard>
    );
  }

  return (
    <AdminCardsConsole
      initialCards={cards}
      canPublish={hasPermission(user.role, "cards:publish")}
      canManageStatus={hasPermission(user.role, "cards:manage_status")}
      portalLabel="Admin"
    />
  );
}

export default function AdminDigitalCardsPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-violet-100 bg-white p-6 text-sm text-slate-600">
          Loading digital cards...
        </div>
      }
    >
      <AdminDigitalCardsContent />
    </Suspense>
  );
}
