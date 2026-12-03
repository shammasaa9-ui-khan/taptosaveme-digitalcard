import type { PackageTierId } from "@/constants";

/**
 * Application role identifiers for server-side RBAC.
 * Customer and staff/administrator roles are strictly separated.
 */
export type StaffRole =
  | "super_admin"
  | "admin"
  | "main_executive"
  | "sales_manager"
  | "employee"
  | "creators";

export type UserRole = StaffRole | "customer";

export type Permission =
  | "super_admin:dashboard"
  | "admin:dashboard"
  | "customers:view"
  | "customers:manage_status"
  | "customers:manage_package"
  | "cards:view"
  | "cards:publish"
  | "cards:manage_status"
  | "packages:view"
  | "packages:manage"
  | "staff:view"
  | "staff:manage"
  | "audit:view"
  | "orders:view"
  | "orders:manage"
  | "settings:manage";

export interface AuthenticatedUser {
  id: string;
  email: string;
  role: UserRole;
  isActive: boolean;
  packageTier?: PackageTierId;
  fullName?: string;
}
