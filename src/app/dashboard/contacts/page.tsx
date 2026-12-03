import type { Metadata } from "next";
import { DashboardSectionPlaceholder } from "@/components/dashboard";
import { ROUTES } from "@/constants";

export const metadata: Metadata = {
  title: "Contacts",
};

export default function DashboardContactsPage() {
  return (
    <DashboardSectionPlaceholder
      title="Saved Contacts"
      description="Route placeholder for captured connections and lead management."
      routePath={ROUTES.DASHBOARD_CONTACTS}
      modulePath="src/features/contacts"
    />
  );
}
