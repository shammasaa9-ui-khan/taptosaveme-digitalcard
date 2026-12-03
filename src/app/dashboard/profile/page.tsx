import { Suspense } from "react";
import type { Metadata } from "next";
import {
  getCustomerWorkspace,
  ProfileEditorForm,
} from "@/features/digital-cards";
import { getAuthenticatedUser } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui";

export const metadata: Metadata = {
  title: "Profile",
};

async function ProfilePageContent() {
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
        <Badge>Customer Profile</Badge>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Profile &amp; Contact Information
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Details saved here power your digital cards and vCard contact downloads.
        </p>
      </div>

      <ProfileEditorForm
        initialProfile={workspace.profile}
        userEmail={user.email}
      />
    </div>
  );
}

export default function DashboardProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-violet-100 bg-white p-6 text-sm text-slate-600">
          Loading profile editor...
        </div>
      }
    >
      <ProfilePageContent />
    </Suspense>
  );
}
