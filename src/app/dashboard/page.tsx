import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, CreditCard, User } from "lucide-react";
import { ROUTES } from "@/constants";
import { getCustomerWorkspace } from "@/features/digital-cards";
import { getAuthenticatedUser } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { Badge, LinkButton, SurfaceCard } from "@/components/ui";

export const metadata: Metadata = {
  title: "Dashboard",
};

async function DashboardOverviewContent() {
  const [user, supabase] = await Promise.all([
    getAuthenticatedUser(),
    createSupabaseServerClient(),
  ]);

  if (!user || !supabase) {
    return null;
  }

  const workspace = await getCustomerWorkspace(supabase, user.id);
  const publishedCount = workspace.cards.filter((c) => c.isPublished).length;

  return (
    <div className="space-y-6">
      <div>
        <Badge>Customer Portal</Badge>
        <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
          Welcome{workspace.profile?.fullName ? `, ${workspace.profile.fullName}` : ""}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage your profile details, customize your digital card design, and
          share your public NFC URL.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <SurfaceCard className="flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <User className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              Customer Profile
            </h2>
            <p className="text-sm text-slate-600">
              {workspace.profile
                ? "Your profile details are saved and ready for your digital cards."
                : "Add your name, contact details, bio, and profile photo to get started."}
            </p>
          </div>
          <LinkButton href={ROUTES.DASHBOARD_PROFILE} variant="outline" size="sm">
            <span>{workspace.profile ? "Edit Profile" : "Set Up Profile"}</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </LinkButton>
        </SurfaceCard>

        <SurfaceCard className="flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-violet-100 text-violet-700">
              <CreditCard className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="text-base font-semibold text-slate-900">
              Digital Cards ({workspace.cards.length})
            </h2>
            <p className="text-sm text-slate-600">
              {publishedCount > 0
                ? `${publishedCount} published card${publishedCount === 1 ? "" : "s"} currently live.`
                : "Create your digital card, pick one of five designs, and publish when ready."}
            </p>
          </div>
          <LinkButton href={ROUTES.DASHBOARD_MY_CARD} size="sm">
            <span>Open Card Generator</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </LinkButton>
        </SurfaceCard>
      </div>

      {workspace.cards.length > 0 ? (
        <SurfaceCard className="space-y-3">
          <h2 className="text-sm font-semibold text-slate-900">Your Cards</h2>
          <div className="divide-y divide-violet-100">
            {workspace.cards.map((card) => (
              <div
                key={card.id}
                className="flex flex-col gap-2 py-3 sm:flex-row sm:items-center sm:justify-between"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-900">
                    {card.title}
                  </p>
                  <p className="font-mono text-xs text-violet-700">
                    /card/{card.slug}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <Badge variant={card.isPublished ? "purple" : "neutral"}>
                    {card.isPublished ? "Published" : "Unpublished"}
                  </Badge>
                  <Link
                    href={ROUTES.DASHBOARD_MY_CARD}
                    className="text-xs font-semibold text-violet-700 hover:underline"
                  >
                    Manage
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </SurfaceCard>
      ) : null}
    </div>
  );
}

export default function DashboardPage() {
  return (
    <Suspense
      fallback={
        <div className="rounded-2xl border border-violet-100 bg-white p-6 text-sm text-slate-600">
          Loading dashboard...
        </div>
      }
    >
      <DashboardOverviewContent />
    </Suspense>
  );
}
