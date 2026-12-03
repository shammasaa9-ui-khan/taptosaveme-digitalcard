import { STAFF_ROLES, USER_ROLES } from "@/constants";
import type { Permission, StaffRole, UserRole } from "@/types";

const VALID_ROLES = new Set<UserRole>([
  USER_ROLES.CUSTOMER,
  ...STAFF_ROLES,
]);

const VALID_STAFF_ROLES = new Set<StaffRole>(STAFF_ROLES);

export const ROLE_PERMISSIONS: Record<UserRole, readonly Permission[]> = {
  super_admin: [
    "super_admin:dashboard",
    "admin:dashboard",
    "customers:view",
    "customers:manage_status",
    "customers:manage_package",
    "cards:view",
    "cards:publish",
    "cards:manage_status",
    "packages:view",
    "packages:manage",
    "staff:view",
    "staff:manage",
    "audit:view",
    "orders:view",
    "orders:manage",
    "settings:manage",
  ],
  admin: [
    "admin:dashboard",
    "customers:view",
    "customers:manage_status",
    "cards:view",
    "cards:publish",
    "cards:manage_status",
  ],
  main_executive: [
    "admin:dashboard",
    "customers:view",
    "customers:manage_status",
    "cards:view",
    "cards:publish",
    "cards:manage_status",
  ],
  sales_manager: [
    "admin:dashboard",
    "customers:view",
    "cards:view",
    "packages:view",
  ],
  employee: [
    "admin:dashboard",
    "customers:view",
    "cards:view",
  ],
  creators: [
    "admin:dashboard",
    "cards:view",
    "cards:publish",
  ],
  customer: [],
};

export function isValidUserRole(value: unknown): value is UserRole {
  return typeof value === "string" && VALID_ROLES.has(value as UserRole);
}

export function isValidStaffRole(value: unknown): value is StaffRole {
  return typeof value === "string" && VALID_STAFF_ROLES.has(value as StaffRole);
}

export function isCustomerRole(role: UserRole): boolean {
  return role === USER_ROLES.CUSTOMER;
}

export function isAdminRole(role: UserRole): boolean {
  return role !== USER_ROLES.CUSTOMER;
}

export function isSuperAdminRole(role: UserRole): boolean {
  return role === USER_ROLES.SUPER_ADMIN;
}

export function hasRequiredRole(
  userRole: UserRole,
  allowedRoles: readonly UserRole[]
): boolean {
  return allowedRoles.includes(userRole);
}

export function getRolePermissions(role: UserRole): readonly Permission[] {
  return ROLE_PERMISSIONS[role] ?? [];
}

export function hasPermission(role: UserRole, permission: Permission): boolean {
  return getRolePermissions(role).includes(permission);
}

export function hasAnyPermission(
  role: UserRole,
  permissions: readonly Permission[]
): boolean {
  return permissions.some((permission) => hasPermission(role, permission));
}
