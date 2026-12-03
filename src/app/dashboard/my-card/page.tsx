import { Suspense } from "react";
import type { Metadata } from "next";
import {
  CardGeneratorWorkspace,
  getCustomerWorkspace,
} from "@/features/digital-cards";
import { getAuthenticatedUser } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui";

export const metadata: Metadata = {
  title: "My Card",
};

async function MyCardContent() {
  const [user, supabase] = await Promise.all([
    getAuthenticatedUser(),
    createSupabaseServerClient(),
  ]);

  if (!user || !supabase) {
    return null;
  }

  const workspace = await getCustomerWorkspace(supabase, user.id);

  return (
    <div className="space-y-6">
      <div>
        <Badge>Digital Card Generator</Badge>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          My Digital Card
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Create or customize your digital card, choose a design, preview live,
          and publish to your public NFC URL.
        </p>
      </div>

      <CardGeneratorWorkspace
        profile={workspace.profile}
        initialCards={workspace.cards}
      />
    </div>
  );
}

export default function DashboardMyCardPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-violet-100 bg-white p-6 text-sm text-slate-600">
          Loading digital card generator...
        </div>
      }
    >
      <MyCardContent />
    </Suspense>
  );
}
