import { Suspense, type ReactNode } from "react";
import { Lock, ShieldAlert } from "lucide-react";
import { ROLE_LABELS, ROUTES, USER_ROLES } from "@/constants";
import { requireRole } from "@/lib/auth";
import { canAccessCustomerDashboard, hasPermission } from "@/lib/permissions";
import type { PortalNavItem, UserRole } from "@/types";
import { Badge, LinkButton, SurfaceCard } from "@/components/ui";
import { SignOutButton } from "@/features/authentication";
import { PortalShell } from "./portal-shell";

interface ProtectedPortalLayoutProps {
  portalTitle: string;
  portalBadge: string;
  allowedRoles: readonly UserRole[];
  navItems: readonly PortalNavItem[];
  enforceCustomerDashboardPackage?: boolean;
  children: ReactNode;
}

function filterNavItemsForRole(
  navItems: readonly PortalNavItem[],
  role: UserRole
): readonly PortalNavItem[] {
  if (role === USER_ROLES.CUSTOMER || role === USER_ROLES.SUPER_ADMIN) {
    return navItems;
  }

  return navItems.filter((item) => {
    if (item.href === ROUTES.ADMIN_CUSTOMERS) {
      return hasPermission(role, "customers:view");
    }
    if (item.href === ROUTES.ADMIN_DIGITAL_CARDS) {
      return hasPermission(role, "cards:view");
    }
    return true;
  });
}

async function VerifiedPortalContent({
  portalTitle,
  portalBadge,
  allowedRoles,
  navItems,
  enforceCustomerDashboardPackage = false,
  children,
}: ProtectedPortalLayoutProps) {
  const user = await requireRole(allowedRoles);

  if (!user.isActive) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-violet-50/40 px-4">
        <SurfaceCard className="w-full max-w-md space-y-4 p-7 text-center">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-100 text-rose-700">
            <ShieldAlert className="h-6 w-6" aria-hidden="true" />
          </div>
          <Badge variant="neutral">Account Suspended</Badge>
          <h1 className="text-xl font-bold text-slate-900">
            Access Currently Suspended
          </h1>
          <p className="text-sm leading-relaxed text-slate-600">
            Your {user.role === USER_ROLES.CUSTOMER ? "customer" : "staff"}{" "}
            access has been suspended by an administrator. Please contact
            TapToSaveMe support for assistance.
          </p>
          <div className="space-y-2.5 pt-2">
            <LinkButton href={ROUTES.HOME} variant="outline" className="w-full">
              Return to Home
            </LinkButton>
            <SignOutButton />
          </div>
        </SurfaceCard>
      </main>
    );
  }

  if (enforceCustomerDashboardPackage) {
    const packageTier = user.packageTier ?? "core";
    if (!canAccessCustomerDashboard(packageTier)) {
      return (
        <main className="flex min-h-screen items-center justify-center bg-violet-50/40 px-4">
          <SurfaceCard className="w-full max-w-md space-y-4 p-7 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-100 text-violet-700">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <Badge>Package: {packageTier.replace("-", " ").toUpperCase()}</Badge>
            <h1 className="text-xl font-bold text-slate-900">
              Customer Dashboard Not Included
            </h1>
            <p className="text-sm leading-relaxed text-slate-600">
              Your current package does not include Customer Dashboard access.
              Upgrade to Core Pro or Select to manage your profile and digital
              cards online.
            </p>
            <div className="space-y-2.5 pt-2">
              <LinkButton href={ROUTES.HOME} variant="outline" className="w-full">
                Return to Home
              </LinkButton>
              <SignOutButton />
            </div>
          </SurfaceCard>
        </main>
      );
    }
  }

  const resolvedBadge =
    user.role !== USER_ROLES.CUSTOMER ? ROLE_LABELS[user.role] : portalBadge;
  const visibleNavItems = filterNavItemsForRole(navItems, user.role);

  return (
    <PortalShell
      portalTitle={portalTitle}
      portalBadge={resolvedBadge}
      userEmail={user.email}
      userRole={user.role}
      navItems={visibleNavItems}
    >
      {children}
    </PortalShell>
  );
}

function PortalLoadingFallback({ portalTitle }: { portalTitle: string }) {
  return (
    <div className="flex min-h-screen items-center justify-center bg-violet-50/40 px-4">
      <div className="rounded-2xl border border-violet-100 bg-white px-6 py-4 text-sm font-medium text-violet-800 shadow-sm">
        Verifying access for {portalTitle}...
      </div>
    </div>
  );
}

export function ProtectedPortalLayout(props: ProtectedPortalLayoutProps) {
  return (
    <Suspense fallback={<PortalLoadingFallback portalTitle={props.portalTitle} />}>
      <VerifiedPortalContent {...props} />
    </Suspense>
  );
}
