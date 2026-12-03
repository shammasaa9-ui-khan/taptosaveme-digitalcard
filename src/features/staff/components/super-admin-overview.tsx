import Link from "next/link";
import {
  Activity,
  ArrowRight,
  CreditCard,
  Eye,
  EyeOff,
  Package,
  Shield,
  Users,
} from "lucide-react";
import { ROLE_LABELS, ROUTES } from "@/constants";
import { Badge, LinkButton, SurfaceCard } from "@/components/ui";
import type { SuperAdminDashboardStats } from "../types";

interface SuperAdminOverviewProps {
  stats: SuperAdminDashboardStats;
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

export function SuperAdminOverview({ stats }: SuperAdminOverviewProps) {
  const totalCustomersSafe = Math.max(stats.totalCustomers, 1);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <Badge>Super Admin Control Center</Badge>
          <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
            Platform Overview
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Monitor customers, digital cards, package distribution, staff roles,
            and administrative audit activity.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <LinkButton href={ROUTES.SUPER_ADMIN_CUSTOMERS} variant="outline" size="sm">
            Manage Customers
          </LinkButton>
          <LinkButton href={ROUTES.SUPER_ADMIN_STAFF} size="sm">
            Manage Staff
          </LinkButton>
        </div>
      </div>

      {/* Primary KPI Grid */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-5">
        <SurfaceCard className="space-y-2 p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Total Customers
            </span>
            <Users className="h-4 w-4 text-violet-700" aria-hidden="true" />
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {stats.totalCustomers}
          </p>
          <p className="text-xs text-slate-600">
            {stats.activeCustomers} active · {stats.suspendedCustomers} suspended
          </p>
        </SurfaceCard>

        <SurfaceCard className="space-y-2 p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Total Digital Cards
            </span>
            <CreditCard className="h-4 w-4 text-violet-700" aria-hidden="true" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{stats.totalCards}</p>
          <p className="text-xs text-slate-600">
            {stats.inactiveCards} deactivated
          </p>
        </SurfaceCard>

        <SurfaceCard className="space-y-2 p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Published Cards
            </span>
            <Eye className="h-4 w-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="text-3xl font-bold text-emerald-700">
            {stats.publishedCards}
          </p>
          <p className="text-xs text-slate-600">Live public card profiles</p>
        </SurfaceCard>

        <SurfaceCard className="space-y-2 p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Unpublished Cards
            </span>
            <EyeOff className="h-4 w-4 text-slate-500" aria-hidden="true" />
          </div>
          <p className="text-3xl font-bold text-slate-900">
            {stats.unpublishedCards}
          </p>
          <p className="text-xs text-slate-600">Private drafts</p>
        </SurfaceCard>

        <SurfaceCard className="space-y-2 p-5">
          <div className="flex items-center justify-between text-slate-500">
            <span className="text-xs font-semibold uppercase tracking-wider">
              Total Staff
            </span>
            <Shield className="h-4 w-4 text-violet-700" aria-hidden="true" />
          </div>
          <p className="text-3xl font-bold text-slate-900">{stats.totalStaff}</p>
          <p className="text-xs text-slate-600">
            {stats.activeStaff} active members
          </p>
        </SurfaceCard>
      </div>

      {/* Package-wise Customer Statistics */}
      <SurfaceCard className="space-y-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2.5">
            <Package className="h-5 w-5 text-violet-700" aria-hidden="true" />
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Package-Wise Customer Statistics
              </h2>
              <p className="text-xs text-slate-600">
                Customer distribution across Core, Core Plus, Core Pro, and Select.
              </p>
            </div>
          </div>
          <Link
            href={ROUTES.SUPER_ADMIN_PACKAGES}
            className="inline-flex items-center gap-1 text-xs font-semibold text-violet-700 hover:underline"
          >
            <span>Configure Packages</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {stats.packageBreakdown.map((pkg) => {
            const percentage = Math.round((pkg.count / totalCustomersSafe) * 100);
            return (
              <div
                key={pkg.packageId}
                className="rounded-xl border border-violet-100 bg-violet-50/30 p-4 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-sm font-semibold text-slate-900">
                    {pkg.name}
                  </span>
                  <Badge variant={pkg.allowCustomerDashboard ? "purple" : "neutral"}>
                    {pkg.allowCustomerDashboard ? "Dashboard" : "No Dashboard"}
                  </Badge>
                </div>
                <p className="text-2xl font-bold text-slate-900">{pkg.count}</p>
                <div className="h-2 w-full overflow-hidden rounded-full bg-violet-100">
                  <div
                    className="h-full rounded-full bg-violet-700 transition-all"
                    style={{ width: `${stats.totalCustomers === 0 ? 0 : percentage}%` }}
                  />
                </div>
                <p className="text-xs text-slate-600">
                  {stats.totalCustomers === 0 ? 0 : percentage}% of customers
                </p>
              </div>
            );
          })}
        </div>
      </SurfaceCard>

      {/* Activity & Audit Feed */}
      <div className="grid gap-6 lg:grid-cols-2">
        <SurfaceCard className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-violet-700" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">
                Recent Customer Activities
              </h2>
            </div>
            <Link
              href={ROUTES.SUPER_ADMIN_CUSTOMERS}
              className="text-xs font-semibold text-violet-700 hover:underline"
            >
              View Customers
            </Link>
          </div>

          {stats.recentCustomerActivities.length === 0 ? (
            <p className="rounded-xl border border-dashed border-violet-200 p-4 text-sm text-slate-500">
              No customer activity recorded yet.
            </p>
          ) : (
            <div className="divide-y divide-violet-100">
              {stats.recentCustomerActivities.map((item) => (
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

        <SurfaceCard className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-violet-700" aria-hidden="true" />
              <h2 className="text-base font-bold text-slate-900">
                Admin Action Audit Log
              </h2>
            </div>
            <Badge variant="outline">Immutable</Badge>
          </div>

          {stats.recentAuditLogs.length === 0 ? (
            <p className="rounded-xl border border-dashed border-violet-200 p-4 text-sm text-slate-500">
              Administrative changes (suspensions, card publishing, package & staff updates) will appear here.
            </p>
          ) : (
            <div className="divide-y divide-violet-100">
              {stats.recentAuditLogs.map((log) => (
                <div
                  key={log.id}
                  className="flex items-start justify-between gap-3 py-2.5"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {log.action}{" "}
                      {log.targetLabel ? `· ${log.targetLabel}` : ""}
                    </p>
                    <p className="truncate text-xs text-slate-500">
                      By {log.actorEmail} (
                      {ROLE_LABELS[log.actorRole as keyof typeof ROLE_LABELS] ??
                        log.actorRole}
                      )
                    </p>
                  </div>
                  <span className="shrink-0 text-xs text-slate-500">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </SurfaceCard>
      </div>
    </div>
  );
}
