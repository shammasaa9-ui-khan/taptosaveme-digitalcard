import { RoutePlaceholder } from "@/components/shared";

interface AdminSectionPlaceholderProps {
  title: string;
  description: string;
  routePath: string;
  modulePath: string;
  portalKind: "Admin" | "Super Admin";
}

export function AdminSectionPlaceholder({
  portalKind,
  ...rest
}: AdminSectionPlaceholderProps) {
  return (
    <RoutePlaceholder
      {...rest}
      badgeText={`${portalKind} Portal · Server-Guarded Phase 1`}
    />
  );
}
