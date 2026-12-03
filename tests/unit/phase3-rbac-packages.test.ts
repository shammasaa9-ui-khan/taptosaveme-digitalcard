import { describe, expect, it } from "vitest";
import { ROLE_LABELS, STAFF_ROLES, USER_ROLES } from "@/constants";
import {
  assignStaffSchema,
  updateStaffRoleSchema,
} from "@/features/staff/schemas";
import { updatePackageConfigSchema } from "@/features/packages/schemas";
import { resolveAuthorizedRedirect } from "@/lib/auth/redirects";
import {
  canAccessCustomerDashboard,
  enforcePackageDashboardInvariant,
  hasPermission,
  isAdminRole,
  isSuperAdminRole,
  mapPackageConfigRow,
  mergePackageCapabilitiesRegistry,
} from "@/lib/permissions";

describe("Phase 3 RBAC across all 7 roles", () => {
  it("recognizes all 6 staff roles and separates customer role", () => {
    expect(STAFF_ROLES).toHaveLength(6);
    for (const role of STAFF_ROLES) {
      expect(isAdminRole(role)).toBe(true);
      expect(ROLE_LABELS[role]).toBeTruthy();
    }
    expect(isAdminRole(USER_ROLES.CUSTOMER)).toBe(false);
    expect(isSuperAdminRole("super_admin")).toBe(true);
    expect(isSuperAdminRole("admin")).toBe(false);
  });

  it("enforces Super Admin, Admin, Staff, and Customer route boundaries", () => {
    // Super Admin can access both /super-admin and /admin, blocked from /dashboard
    expect(resolveAuthorizedRedirect("super_admin", "/super-admin/staff")).toBe(
      "/super-admin/staff"
    );
    expect(resolveAuthorizedRedirect("super_admin", "/admin/customers")).toBe(
      "/admin/customers"
    );
    expect(resolveAuthorizedRedirect("super_admin", "/dashboard")).toBe(
      "/super-admin"
    );

    // Ordinary Admin & all non-super staff roles can access /admin, blocked from /super-admin and /dashboard
    for (const staffRole of [
      "admin",
      "main_executive",
      "sales_manager",
      "employee",
      "creators",
    ] as const) {
      expect(resolveAuthorizedRedirect(staffRole, "/admin/digital-cards")).toBe(
        "/admin/digital-cards"
      );
      expect(resolveAuthorizedRedirect(staffRole, "/super-admin")).toBe("/admin");
      expect(resolveAuthorizedRedirect(staffRole, "/super-admin/packages")).toBe(
        "/admin"
      );
      expect(resolveAuthorizedRedirect(staffRole, "/dashboard")).toBe("/admin");
    }

    // Customer is blocked from /admin and /super-admin
    expect(resolveAuthorizedRedirect("customer", "/admin")).toBe("/dashboard");
    expect(resolveAuthorizedRedirect("customer", "/super-admin")).toBe(
      "/dashboard"
    );
  });

  it("enforces fine-grained server permission matrix", () => {
    expect(hasPermission("super_admin", "staff:manage")).toBe(true);
    expect(hasPermission("super_admin", "packages:manage")).toBe(true);
    expect(hasPermission("super_admin", "audit:view")).toBe(true);

    // Admin & Main Executive: operational management, no Super Admin ops
    for (const role of ["admin", "main_executive"] as const) {
      expect(hasPermission(role, "customers:view")).toBe(true);
      expect(hasPermission(role, "customers:manage_status")).toBe(true);
      expect(hasPermission(role, "cards:publish")).toBe(true);
      expect(hasPermission(role, "cards:manage_status")).toBe(true);
      expect(hasPermission(role, "customers:manage_package")).toBe(false);
      expect(hasPermission(role, "packages:manage")).toBe(false);
      expect(hasPermission(role, "staff:manage")).toBe(false);
      expect(hasPermission(role, "super_admin:dashboard")).toBe(false);
    }

    // Sales Manager & Employee: read-only operational views
    expect(hasPermission("sales_manager", "customers:view")).toBe(true);
    expect(hasPermission("sales_manager", "packages:view")).toBe(true);
    expect(hasPermission("sales_manager", "customers:manage_status")).toBe(false);
    expect(hasPermission("sales_manager", "cards:publish")).toBe(false);

    expect(hasPermission("employee", "customers:view")).toBe(true);
    expect(hasPermission("employee", "cards:view")).toBe(true);
    expect(hasPermission("employee", "cards:publish")).toBe(false);
    expect(hasPermission("employee", "customers:manage_status")).toBe(false);

    // Creators: card view + publish only, no customer directory or card deactivation
    expect(hasPermission("creators", "cards:view")).toBe(true);
    expect(hasPermission("creators", "cards:publish")).toBe(true);
    expect(hasPermission("creators", "cards:manage_status")).toBe(false);
    expect(hasPermission("creators", "customers:view")).toBe(false);

    // Customer: zero admin permissions
    expect(hasPermission("customer", "admin:dashboard")).toBe(false);
    expect(hasPermission("customer", "cards:view")).toBe(false);
  });
});

describe("Phase 3 Package capability & policy invariants", () => {
  it("preserves Core/Core Plus dashboard lock and Core Pro/Select dashboard access", () => {
    expect(canAccessCustomerDashboard("core")).toBe(false);
    expect(canAccessCustomerDashboard("core-plus")).toBe(false);
    expect(canAccessCustomerDashboard("core-pro")).toBe(true);
    expect(canAccessCustomerDashboard("select")).toBe(true);

    expect(enforcePackageDashboardInvariant("core")).toBe(false);
    expect(enforcePackageDashboardInvariant("core-plus")).toBe(false);
    expect(enforcePackageDashboardInvariant("core-pro")).toBe(true);
    expect(enforcePackageDashboardInvariant("select")).toBe(true);

    const mappedCore = mapPackageConfigRow({
      package_id: "core",
      max_cards: 2,
      allowed_designs: ["signature-violet"],
      allow_qr_download: true,
      allow_social_links: true,
      allow_custom_slug: false,
    });
    expect(mappedCore.allowCustomerDashboard).toBe(false);
    expect(mappedCore.maxCards).toBe(2);

    const registry = mergePackageCapabilitiesRegistry([
      {
        package_id: "core-pro",
        max_cards: 8,
        allowed_designs: ["signature-violet", "royal-gradient"],
        allow_qr_download: true,
        allow_social_links: true,
        allow_custom_slug: true,
      },
    ]);
    expect(registry["core-pro"].allowCustomerDashboard).toBe(true);
    expect(registry["core-pro"].maxCards).toBe(8);
  });

  it("validates staff and package management schemas", () => {
    expect(
      assignStaffSchema.safeParse({
        email: "exec@taptosaveme.com",
        fullName: "Main Exec",
        role: "main_executive",
      }).success
    ).toBe(true);

    expect(
      updateStaffRoleSchema.safeParse({
        staffId: "staff-1",
        role: "customer",
      }).success
    ).toBe(false);

    expect(
      updatePackageConfigSchema.safeParse({
        packageId: "core-pro",
        maxCards: 5,
        allowedDesigns: ["signature-violet", "minimal-white"],
        allowQrDownload: true,
        allowSocialLinks: true,
        allowCustomSlug: true,
      }).success
    ).toBe(true);
  });
});
