import type { Metadata } from "next";
import { DashboardSectionPlaceholder } from "@/components/dashboard";
import { ROUTES } from "@/constants";

export const metadata: Metadata = {
  title: "Settings",
};

export default function DashboardSettingsPage() {
  return (
    <DashboardSectionPlaceholder
      title="Account Settings"
      description="Route placeholder for customer account security, preferences, and package status."
      routePath={ROUTES.DASHBOARD_SETTINGS}
      modulePath="src/features/customers"
    />
  );
}
