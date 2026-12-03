import type { ReactNode } from "react";
import { ProtectedPortalLayout } from "@/components/layout";
import { ADMIN_NAV_ITEMS } from "@/config";
import { ADMIN_ROLES } from "@/constants";

export const instant = false;

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <ProtectedPortalLayout
      portalTitle="Admin Portal"
      portalBadge="Admin"
      allowedRoles={ADMIN_ROLES}
      navItems={ADMIN_NAV_ITEMS}
    >
      {children}
    </ProtectedPortalLayout>
  );
}
