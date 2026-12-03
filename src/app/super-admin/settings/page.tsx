import type { Metadata } from "next";
import { AdminSectionPlaceholder } from "@/components/admin";
import { ROUTES } from "@/constants";

export const metadata: Metadata = {
  title: "Super Admin · Settings",
};

export default function SuperAdminSettingsPage() {
  return (
    <AdminSectionPlaceholder
      portalKind="Super Admin"
      title="Platform Settings"
      description="Route placeholder for global TapToSaveMe platform configuration."
      routePath={ROUTES.SUPER_ADMIN_SETTINGS}
      modulePath="src/config"
    />
  );
}
