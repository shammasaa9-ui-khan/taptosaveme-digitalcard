import type { Metadata } from "next";
import { AdminSectionPlaceholder } from "@/components/admin";
import { ROUTES } from "@/constants";

export const metadata: Metadata = {
  title: "Super Admin · Orders",
};

export default function SuperAdminOrdersPage() {
  return (
    <AdminSectionPlaceholder
      portalKind="Super Admin"
      title="Orders & Integrations"
      description="Route placeholder for future E-commerce order synchronization and fulfillment tracking."
      routePath={ROUTES.SUPER_ADMIN_ORDERS}
      modulePath="src/features/integrations"
    />
  );
}
