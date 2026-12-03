import type { ReactNode } from "react";
import { ProtectedPortalLayout } from "@/components/layout";
import { CUSTOMER_NAV_ITEMS } from "@/config";
import { USER_ROLES } from "@/constants";

export const instant = false;

export default function DashboardLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedPortalLayout
      portalTitle="Customer Dashboard"
      portalBadge="Customer"
      allowedRoles={[USER_ROLES.CUSTOMER]}
      navItems={CUSTOMER_NAV_ITEMS}
      enforceCustomerDashboardPackage
    >
      {children}
    </ProtectedPortalLayout>
  );
}
