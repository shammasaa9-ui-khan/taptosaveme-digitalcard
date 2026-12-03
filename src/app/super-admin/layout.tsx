import type { ReactNode } from "react";
import { ProtectedPortalLayout } from "@/components/layout";
import { SUPER_ADMIN_NAV_ITEMS } from "@/config";
import { USER_ROLES } from "@/constants";

export const instant = false;

export default function SuperAdminLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedPortalLayout
      portalTitle="Super Admin Portal"
      portalBadge="Super Admin"
      allowedRoles={[USER_ROLES.SUPER_ADMIN]}
      navItems={SUPER_ADMIN_NAV_ITEMS}
    >
      {children}
    </ProtectedPortalLayout>
  );
}
