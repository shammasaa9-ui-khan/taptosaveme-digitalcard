import { afterEach, describe, expect, it, vi } from "vitest";
import {
  getEcommerceWebhookSecret,
  getPublicSupabaseEnv,
  getServerIntegrationEnvStatus,
  getServiceRoleKey,
} from "@/config/env";
import {
  ROLE_PERMISSIONS,
  getRolePermissions,
  hasAnyPermission,
  hasPermission,
} from "@/lib/permissions";
import type { Permission, UserRole } from "@/types";

const PHASE4_PERMISSIONS: readonly Permission[] = [
  "orders:view",
  "orders:manage",
  "settings:manage",
];

const NON_SUPER_ADMIN_ROLES: readonly UserRole[] = [
  "admin",
  "main_executive",
  "sales_manager",
  "employee",
  "creators",
  "customer",
];

describe("Phase 4 Step 1 RBAC preparation", () => {
  it("grants orders:view, orders:manage, and settings:manage exclusively to super_admin", () => {
    for (const permission of PHASE4_PERMISSIONS) {
      expect(hasPermission("super_admin", permission)).toBe(true);
    }
    expect(hasAnyPermission("super_admin", PHASE4_PERMISSIONS)).toBe(true);

    for (const role of NON_SUPER_ADMIN_ROLES) {
      for (const permission of PHASE4_PERMISSIONS) {
        expect(hasPermission(role, permission)).toBe(false);
      }
      expect(hasAnyPermission(role, PHASE4_PERMISSIONS)).toBe(false);
    }
  });

  it("preserves all existing Phase 3 role permissions unchanged", () => {
    expect(getRolePermissions("admin")).toEqual([
      "admin:dashboard",
      "customers:view",
      "customers:manage_status",
      "cards:view",
      "cards:publish",
      "cards:manage_status",
    ]);
    expect(getRolePermissions("main_executive")).toEqual([
      "admin:dashboard",
      "customers:view",
      "customers:manage_status",
      "cards:view",
      "cards:publish",
      "cards:manage_status",
    ]);
    expect(getRolePermissions("sales_manager")).toEqual([
      "admin:dashboard",
      "customers:view",
      "cards:view",
      "packages:view",
    ]);
    expect(getRolePermissions("employee")).toEqual([
      "admin:dashboard",
      "customers:view",
      "cards:view",
    ]);
    expect(getRolePermissions("creators")).toEqual([
      "admin:dashboard",
      "cards:view",
      "cards:publish",
    ]);
    expect(getRolePermissions("customer")).toEqual([]);

    expect(ROLE_PERMISSIONS.super_admin).toContain("audit:view");
    expect(ROLE_PERMISSIONS.super_admin).toContain("staff:manage");
    expect(ROLE_PERMISSIONS.super_admin).toContain("packages:manage");
  });
});

describe("Phase 4 Step 1 server-only environment preparation", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("evaluates integration secret status lazily without breaking unconfigured apps", () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "");
    vi.stubEnv("ECOMMERCE_WEBHOOK_SECRET", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY", "sb_publishable_test");

    expect(getPublicSupabaseEnv()).toEqual({
      url: "https://example.supabase.co",
      anonKey: "sb_publishable_test",
      isConfigured: true,
    });

    expect(getServerIntegrationEnvStatus()).toEqual({
      hasServiceRoleKey: false,
      hasWebhookSecret: false,
      isWebhookConfigured: false,
    });

    expect(() => getServiceRoleKey()).toThrow(
      "Missing SUPABASE_SERVICE_ROLE_KEY environment variable."
    );
    expect(() => getEcommerceWebhookSecret()).toThrow(
      "Missing ECOMMERCE_WEBHOOK_SECRET environment variable."
    );
  });

  it("reads trimmed server-only secrets when configured", () => {
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "  srv-test-key  ");
    vi.stubEnv("ECOMMERCE_WEBHOOK_SECRET", "  whsec-test-secret  ");

    expect(getServiceRoleKey()).toBe("srv-test-key");
    expect(getEcommerceWebhookSecret()).toBe("whsec-test-secret");
    expect(getServerIntegrationEnvStatus()).toEqual({
      hasServiceRoleKey: true,
      hasWebhookSecret: true,
      isWebhookConfigured: true,
    });
  });

  it("blocks access to server-only secrets inside browser globals", () => {
    vi.stubGlobal("window", {});
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "srv-test-key");
    vi.stubEnv("ECOMMERCE_WEBHOOK_SECRET", "whsec-test-secret");

    expect(() => getServiceRoleKey()).toThrow(
      "SUPABASE_SERVICE_ROLE_KEY must never be accessed in the browser."
    );
    expect(() => getEcommerceWebhookSecret()).toThrow(
      "ECOMMERCE_WEBHOOK_SECRET must never be accessed in the browser."
    );
    expect(() => getServerIntegrationEnvStatus()).toThrow(
      "Server integration environment status must never be accessed in the browser."
    );
  });
});
