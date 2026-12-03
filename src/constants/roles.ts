import type { StaffRole, UserRole } from "@/types";

export const USER_ROLES: Record<Uppercase<UserRole>, UserRole> = {
  CUSTOMER: "customer",
  ADMIN: "admin",
  SUPER_ADMIN: "super_admin",
  MAIN_EXECUTIVE: "main_executive",
  SALES_MANAGER: "sales_manager",
  EMPLOYEE: "employee",
  CREATORS: "creators",
};

export const STAFF_ROLES: readonly StaffRole[] = [
  "super_admin",
  "admin",
  "main_executive",
  "sales_manager",
  "employee",
  "creators",
];

export const ADMIN_ROLES: readonly UserRole[] = [
  USER_ROLES.ADMIN,
  USER_ROLES.MAIN_EXECUTIVE,
  USER_ROLES.SALES_MANAGER,
  USER_ROLES.EMPLOYEE,
  USER_ROLES.CREATORS,
  USER_ROLES.SUPER_ADMIN,
];

export const ROLE_LABELS: Record<UserRole, string> = {
  super_admin: "Super Admin",
  admin: "Admin",
  main_executive: "Main Executive",
  sales_manager: "Sales Manager",
  employee: "Employee",
  creators: "Creators",
  customer: "Customer",
};

export const ROLE_DEFAULT_REDIRECT: Record<UserRole, string> = {
  customer: "/dashboard",
  admin: "/admin",
  main_executive: "/admin",
  sales_manager: "/admin",
  employee: "/admin",
  creators: "/admin",
  super_admin: "/super-admin",
};
