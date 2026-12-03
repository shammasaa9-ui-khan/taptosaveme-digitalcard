import { RoutePlaceholder } from "@/components/shared";

interface DashboardSectionPlaceholderProps {
  title: string;
  description: string;
  routePath: string;
  modulePath: string;
}

export function DashboardSectionPlaceholder(
  props: DashboardSectionPlaceholderProps
) {
  return <RoutePlaceholder {...props} badgeText="Customer Portal · Phase 1" />;
}
