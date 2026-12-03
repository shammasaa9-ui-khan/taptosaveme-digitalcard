import { Activity, CreditCard, Eye, EyeOff, Users } from "lucide-react";
import { ROLE_LABELS, ROUTES } from "@/constants";
import { hasPermission } from "@/lib/permissions";
import type { UserRole } from "@/types";
import { Badge, LinkButton, SurfaceCard } from "@/components/ui";
import type { AdminDashboardStats } from "../types";

interface AdminOverviewProps {
  stats: AdminDashboardStats;
  actorRole: UserRole;
}

function formatDateTime(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      hour: "numeric",
      minute: "2-digit",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AdminOverview({ stats, actorRole }: AdminOverviewProps) {
  const canViewCustomers = hasPermission(actorRole, "customers:view");
  const canViewCards = hasPermission(actorRole, "cards:view");

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge>{ROLE_LABELS[actorRole]} Workspace</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Admin Operations Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Role-scoped operational workspace for customer support and digital
            card management.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          {canViewCustomers ? (
            <LinkButton href={ROUTES.ADMIN_CUSTOMERS} variant="outline" size="sm">
              Customers
            </LinkButton>
          ) : null}
          {canViewCards ? (
            <LinkButton href={ROUTES.ADMIN_DIGITAL_CARDS} size="sm">
              Digital Cards
            </LinkButton>
          ) : null}
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {canViewCustomers && stats.totalCustomers !== null ? (
          <SurfaceCard className="space-y-2 p-5">
            <div className="flex items-center justify-between text-slate-500">
              <span className="text-xs font-semibold uppercase tracking-wider">
                Customers
              </span>
              <Users className="h-4 w-4 text-violet-700" aria-hidden="true" />
            </div>
            <p className="text-3xl font-bold text-slate-900">
              {stats.totalCustomers}
            </p>
            <p className="text-xs text-slate-600">
              {stats.activeCustomers ?? 0} active accounts
            </p>
          </SurfaceCard>
        ) : null}

        <SurfaceCard className="space-y-2 p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Digital Cards
            </span>
            <CreditCard className="h-4 w-4 text-violet-700" aria-hidden="true" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{stats.totalCards}</p>
          <p className="text-xs text-slate-600">Total managed cards</p>
        </SurfaceCard>

        <SurfaceCard className="space-y-2 p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Published
            </span>
            <Eye className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="text-3xl font-bold text-emerald-700">
            {stats.publishedCards}
          </p>
          <p className="text-xs text-slate-600">Publicly visible cards</p>
        </SurfaceCard>

        <SurfaceCard className="space-y-2 p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Unpublished
            </span>
            <EyeOff className="h-4 w-4 text-slate-500" aria-hidden="true" />
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {stats.unpublishedCards}
          </p>
          <p className="text-xs text-slate-600">Private cards</p>
        </SurfaceCard>
      </div>

      <SurfaceCard className="space-y-4">
        <div className="flex items-center gap-2">
          <Activity className="h-4 w-4 text-violet-700" aria-hidden="true" />
          <h2 className="text-base font-bold text-slate-900">
            Recent Activity
          </h2>
        </div>

        {stats.recentActivities.length === 0 ? (
          <p className="rounded-xl border border-dashed border-violet-200 p-4 text-sm text-slate-500">
            No recent activity found.
          </p>
        ) : (
          <div className="divide-y divide-violet-100">
            {stats.recentActivities.map((item) => (
              <div
                key={item.id}
                className="flex items-start justify-between gap-3 py-2.5"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium text-slate-900">
                    {item.title}
                  </p>
                  <p className="truncate text-xs text-slate-500">
                    {item.subtitle}
                  </p>
                </div>
                <span className="shrink-0 text-xs text-slate-500">
                  {formatDateTime(item.timestamp)}
                </span>
              </div>
            ))}
          </div>
        )}
      </SurfaceCard>
    </div>
  );
}
