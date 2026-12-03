import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CARD_DESIGNS, PACKAGE_TIERS } from "@/constants";
import {
  listManagedCustomers,
  setCustomerAccessStatus,
  updateCustomerPackageTier,
} from "@/features/customers";
import {
  createDigitalCard,
  getAdminCardPreview,
  getPublicCardBySlug,
  listAdminDigitalCards,
  setAdminCardActiveStatus,
  setAdminCardPublishStatus,
} from "@/features/digital-cards";
import {
  listManagedPackages,
  updatePackageConfiguration,
} from "@/features/packages";
import {
  assignStaffMemberByEmail,
  getAdminDashboardData,
  getSuperAdminDashboardData,
  listStaffMembers,
  setStaffMemberStatus,
  updateStaffMemberRole,
} from "@/features/staff";
import type { AuthenticatedUser, Database } from "@/types";

type TableName = keyof Database["public"]["Tables"];
type AnyRow = Record<string, unknown>;

function createPhase3InMemorySupabase() {
  const now = "2026-12-03T09:00:00.000Z";
  const tables: Record<TableName, AnyRow[]> = {
    card_designs: CARD_DESIGNS.map((d, index) => ({
      id: `design-${index + 1}`,
      slug: d.id,
      name: d.name,
      description: d.description,
      is_active: true,
      sort_order: index + 1,
      created_at: now,
      updated_at: now,
    })),
    customer_profiles: [
      {
        id: "prof-1",
        user_id: "cust-user-1",
        package_tier: "core-pro",
        full_name: "Ayesha Perera",
        designation: "Founder",
        company_name: "TapToSaveMe",
        avatar_url: null,
        avatar_path: null,
        phone: "+94771234567",
        whatsapp: "+94771234567",
        email: "ayesha@example.com",
        website: "https://taptosaveme.com",
        address: "Colombo",
        bio: "Private customer bio",
        is_active: true,
        suspended_at: null,
        created_at: "2026-12-01T10:00:00.000Z",
        updated_at: "2026-12-02T10:00:00.000Z",
      },
      {
        id: "prof-2",
        user_id: "cust-user-2",
        package_tier: "core",
        full_name: "Nimal Silva",
        designation: "Engineer",
        company_name: "Core Corp",
        avatar_url: null,
        avatar_path: null,
        phone: "+94770000000",
        whatsapp: "",
        email: "nimal@example.com",
        website: "",
        address: "",
        bio: "",
        is_active: true,
        suspended_at: null,
        created_at: "2026-12-02T08:00:00.000Z",
        updated_at: "2026-12-02T08:00:00.000Z",
      },
    ],
    digital_cards: [
      {
        id: "card-1",
        user_id: "cust-user-1",
        profile_id: "prof-1",
        design_id: "design-1",
        slug: "ayesha-perera",
        title: "Ayesha Primary",
        is_published: true,
        is_active: true,
        created_at: "2026-12-02T11:00:00.000Z",
        updated_at: "2026-12-02T12:00:00.000Z",
      },
      {
        id: "card-2",
        user_id: "cust-user-2",
        profile_id: "prof-2",
        design_id: "design-2",
        slug: "nimal-card",
        title: "Nimal Draft",
        is_published: false,
        is_active: true,
        created_at: "2026-12-02T12:00:00.000Z",
        updated_at: "2026-12-02T12:00:00.000Z",
      },
    ],
    card_social_links: [
      {
        id: "social-1",
        card_id: "card-1",
        user_id: "cust-user-1",
        platform: "linkedin",
        url: "https://linkedin.com/in/ayesha",
        created_at: now,
        updated_at: now,
      },
    ],
    package_configs: PACKAGE_TIERS.map((tier, idx) => ({
      package_id: tier.id,
      name: tier.name,
      tagline: tier.tagline,
      allow_customer_dashboard: tier.id === "core-pro" || tier.id === "select",
      max_cards: [1, 3, 5, 10][idx],
      allowed_designs: CARD_DESIGNS.map((d) => d.id),
      allow_qr_download: true,
      allow_social_links: true,
      allow_custom_slug: true,
      updated_at: now,
    })),
    staff_members: [
      {
        id: "staff-super",
        user_id: "super-user-1",
        email: "super@taptosaveme.com",
        full_name: "Root Super Admin",
        role: "super_admin",
        is_active: true,
        created_by: null,
        created_at: now,
        updated_at: now,
      },
    ],
    admin_audit_logs: [],
  };

  let seq = 1;

  function buildQuery(table: TableName) {
    const filters: Array<(row: AnyRow) => boolean> = [];
    let orderKey: string | null = null;
    let orderAsc = true;
    let limitCount: number | null = null;
    let operation: "select" | "insert" | "update" | "upsert" = "select";
    let payload: AnyRow | AnyRow[] | null = null;
    let onConflict: string | null = null;

    const execute = async (): Promise<{
      data: AnyRow | AnyRow[] | null;
      error: { message: string } | null;
      count?: number;
    }> => {
      const ts = new Date().toISOString();

        if (operation === "select") {
        let rows = tables[table].filter((r) => filters.every((fn) => fn(r)));
        if (orderKey) {
          rows = [...rows].sort((a, b) => {
            const av = String(a[orderKey!] ?? "");
            const bv = String(b[orderKey!] ?? "");
            return orderAsc ? av.localeCompare(bv) : bv.localeCompare(av);
          });
        }
        if (limitCount !== null) {
          rows = rows.slice(0, limitCount);
        }
        return {
          data: rows.map((r) => ({ ...r })),
          error: null,
          count: rows.length,
        };
      }

      if (operation === "insert") {
        const items = Array.isArray(payload) ? payload : [payload!];
        const inserted: AnyRow[] = [];
        for (const item of items) {
          const row: AnyRow = {
            id: `${table}-${seq++}`,
            created_at: ts,
            updated_at: ts,
            ...item,
          };
          tables[table].push(row);
          inserted.push({ ...row });
        }
        return { data: inserted, error: null };
      }

      if (operation === "upsert") {
        const items = Array.isArray(payload) ? payload : [payload!];
        const conflictCol = onConflict ?? "id";
        const saved: AnyRow[] = [];
        for (const item of items) {
          const existing = tables[table].find(
            (r) => r[conflictCol] === item[conflictCol]
          );
          if (existing) {
            Object.assign(existing, item, { updated_at: ts });
            saved.push({ ...existing });
          } else {
            const row: AnyRow = {
              id: `${table}-${seq++}`,
              created_at: ts,
              updated_at: ts,
              ...item,
            };
            tables[table].push(row);
            saved.push({ ...row });
          }
        }
        return { data: saved, error: null };
      }

      if (operation === "update") {
        const matching = tables[table].filter((r) =>
          filters.every((fn) => fn(r))
        );
        for (const row of matching) {
          Object.assign(row, payload ?? {}, { updated_at: ts });
        }
        return { data: matching.map((r) => ({ ...r })), error: null };
      }

      return { data: null, error: null };
    };

    const builder = {
      select() {
        return builder;
      },
      insert(values: AnyRow | AnyRow[]) {
        operation = "insert";
        payload = values;
        return builder;
      },
      upsert(values: AnyRow | AnyRow[], opts?: { onConflict?: string }) {
        operation = "upsert";
        payload = values;
        onConflict = opts?.onConflict ?? null;
        return builder;
      },
      update(values: AnyRow) {
        operation = "update";
        payload = values;
        return builder;
      },
      eq(col: string, val: unknown) {
        filters.push((row) => row[col] === val);
        return builder;
      },
      ilike(col: string, val: string) {
        filters.push(
          (row) => String(row[col] ?? "").toLowerCase() === val.toLowerCase()
        );
        return builder;
      },
      order(col: string, opts?: { ascending?: boolean }) {
        orderKey = col;
        orderAsc = opts?.ascending ?? true;
        return builder;
      },
      limit(count: number) {
        limitCount = count;
        return builder;
      },
      async maybeSingle() {
        const res = await execute();
        const rows = Array.isArray(res.data) ? res.data : [];
        return { data: rows[0] ?? null, error: res.error };
      },
      async single() {
        const res = await execute();
        const rows = Array.isArray(res.data) ? res.data : [];
        if (!rows[0]) {
          return { data: null, error: { message: "Not found" } };
        }
        return { data: rows[0], error: null };
      },
      then<TResult1 = unknown, TResult2 = never>(
        onfulfilled?:
          | ((value: Awaited<ReturnType<typeof execute>>) => TResult1 | PromiseLike<TResult1>)
          | null,
        onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
      ) {
        return execute().then(onfulfilled, onrejected);
      },
    };

    return builder;
  }

  const client = {
    from: (table: TableName) => buildQuery(table),
  } as unknown as SupabaseClient<Database>;

  return { client, tables };
}

const SUPER_ADMIN: AuthenticatedUser = {
  id: "super-user-1",
  email: "super@taptosaveme.com",
  role: "super_admin",
  isActive: true,
};

const ADMIN: AuthenticatedUser = {
  id: "admin-user-1",
  email: "admin@taptosaveme.com",
  role: "admin",
  isActive: true,
};

const MAIN_EXECUTIVE: AuthenticatedUser = {
  id: "exec-user-1",
  email: "exec@taptosaveme.com",
  role: "main_executive",
  isActive: true,
};

const SALES_MANAGER: AuthenticatedUser = {
  id: "sales-user-1",
  email: "sales@taptosaveme.com",
  role: "sales_manager",
  isActive: true,
};

const EMPLOYEE: AuthenticatedUser = {
  id: "emp-user-1",
  email: "emp@taptosaveme.com",
  role: "employee",
  isActive: true,
};

const CREATOR: AuthenticatedUser = {
  id: "creator-user-1",
  email: "creator@taptosaveme.com",
  role: "creators",
  isActive: true,
};

const CUSTOMER: AuthenticatedUser = {
  id: "cust-user-1",
  email: "ayesha@example.com",
  role: "customer",
  isActive: true,
  packageTier: "core-pro",
};

describe("Phase 3 Super Admin, Admin, Staff & Customer Management", () => {
  it("computes Super Admin metrics, rejects unauthorized roles, and enforces Customer isolation", async () => {
    const { client } = createPhase3InMemorySupabase();

    const stats = await getSuperAdminDashboardData(client, SUPER_ADMIN.role);
    expect(stats.totalCustomers).toBe(2);
    expect(stats.totalCards).toBe(2);
    expect(stats.publishedCards).toBe(1);
    expect(stats.unpublishedCards).toBe(1);
    expect(stats.totalStaff).toBe(1);
    expect(stats.packageBreakdown.find((p) => p.packageId === "core")?.count).toBe(1);
    expect(stats.packageBreakdown.find((p) => p.packageId === "core-pro")?.count).toBe(1);

    // Ordinary Admin, Creators, and Customer cannot access Super Admin dashboard
    await expect(getSuperAdminDashboardData(client, ADMIN.role)).rejects.toThrowError(
      /Forbidden/
    );
    await expect(getSuperAdminDashboardData(client, CUSTOMER.role)).rejects.toThrowError(
      /Forbidden/
    );

    // Creators sees Admin overview without customer counts
    const creatorDashboard = await getAdminDashboardData(client, CREATOR.role);
    expect(creatorDashboard.totalCustomers).toBeNull();
    expect(creatorDashboard.totalCards).toBe(2);
  });

  it("manages customers (search, filter, suspend/activate, package upgrade) with role enforcement and audit logs", async () => {
    const { client, tables } = createPhase3InMemorySupabase();

    // Search & filter
    const filtered = await listManagedCustomers(client, ADMIN.role, {
      query: "ayesha",
      packageTier: "core-pro",
    });
    expect(filtered).toHaveLength(1);
    expect(filtered[0].cards).toHaveLength(1);
    expect(filtered[0].createdAt).toBe("2026-12-01T10:00:00.000Z");

    // Creators & Customers cannot list customers
    await expect(listManagedCustomers(client, CREATOR.role)).rejects.toThrowError(
      /Forbidden/
    );
    await expect(listManagedCustomers(client, CUSTOMER.role)).rejects.toThrowError(
      /Forbidden/
    );

    // Admin can suspend & reactivate customer access
    const suspended = await setCustomerAccessStatus(client, ADMIN, "prof-1", false);
    expect(suspended.isActive).toBe(false);
    expect(suspended.suspendedAt).not.toBeNull();

    const reactivated = await setCustomerAccessStatus(client, ADMIN, "prof-1", true);
    expect(reactivated.isActive).toBe(true);

    // Employee & Customer cannot suspend customers
    await expect(
      setCustomerAccessStatus(client, EMPLOYEE, "prof-1", false)
    ).rejects.toThrowError(/Forbidden/);
    await expect(
      setCustomerAccessStatus(client, CUSTOMER, "prof-1", false)
    ).rejects.toThrowError(/Forbidden/);

    // Only Super Admin can change customer package tier
    await expect(
      updateCustomerPackageTier(client, ADMIN, "prof-2", "select")
    ).rejects.toThrowError(/Forbidden/);

    const upgraded = await updateCustomerPackageTier(
      client,
      SUPER_ADMIN,
      "prof-2",
      "select"
    );
    expect(upgraded.packageTier).toBe("select");

    expect(tables.admin_audit_logs.map((l) => l.action)).toEqual([
      "customer.suspended",
      "customer.activated",
      "customer.package_updated",
    ]);
  });

  it("manages digital cards with search, safe preview, publish/activate permissions, and audit logging", async () => {
    const { client, tables } = createPhase3InMemorySupabase();

    // Admin can search by customer name or card slug
    const byOwner = await listAdminDigitalCards(client, ADMIN.role, {
      query: "Ayesha",
    });
    expect(byOwner).toHaveLength(1);
    expect(byOwner[0].slug).toBe("ayesha-perera");

    // Creators sees cards without exposing ownerName/private customer fields
    const creatorCards = await listAdminDigitalCards(client, CREATOR.role, {
      query: "nimal-card",
    });
    expect(creatorCards).toHaveLength(1);
    expect(creatorCards[0].ownerName).toBeNull();

    // Creators can preview card and publish/unpublish, but CANNOT activate/deactivate cards
    const preview = await getAdminCardPreview(client, CREATOR.role, "card-1");
    expect(preview?.slug).toBe("ayesha-perera");
    expect(preview?.socialLinks.linkedin).toBe("https://linkedin.com/in/ayesha");

    const published = await setAdminCardPublishStatus(
      client,
      CREATOR,
      "card-2",
      true
    );
    expect(published.isPublished).toBe(true);

    await expect(
      setAdminCardActiveStatus(client, CREATOR, "card-2", false)
    ).rejects.toThrowError(/Forbidden/);

    // Employee & Customer cannot publish or deactivate cards
    await expect(
      setAdminCardPublishStatus(client, EMPLOYEE, "card-2", false)
    ).rejects.toThrowError(/Forbidden/);
    await expect(
      setAdminCardActiveStatus(client, CUSTOMER, "card-1", false)
    ).rejects.toThrowError(/Forbidden/);

    // Admin CAN deactivate and reactivate cards
    const deactivated = await setAdminCardActiveStatus(
      client,
      ADMIN,
      "card-1",
      false
    );
    expect(deactivated.isActive).toBe(false);

    expect(tables.admin_audit_logs.map((l) => l.action)).toEqual([
      "card.published",
      "card.deactivated",
    ]);
  });

  it("enforces Super Admin-only staff & package management and self-lockout protection", async () => {
    const { client, tables } = createPhase3InMemorySupabase();

    // Ordinary Admin & Customer cannot list or manage staff or packages
    await expect(listStaffMembers(client, ADMIN.role)).rejects.toThrowError(
      /Forbidden/
    );
    await expect(
      assignStaffMemberByEmail(client, ADMIN, {
        email: "nimal@example.com",
        fullName: "Nimal Silva",
        role: "sales_manager",
      })
    ).rejects.toThrowError(/Forbidden/);
    await expect(
      updatePackageConfiguration(client, ADMIN, {
        packageId: "core",
        maxCards: 2,
        allowedDesigns: ["signature-violet"],
        allowQrDownload: true,
        allowSocialLinks: true,
        allowCustomSlug: true,
      })
    ).rejects.toThrowError(/Forbidden/);

    // Super Admin can assign staff, change role, and deactivate staff
    const assigned = await assignStaffMemberByEmail(client, SUPER_ADMIN, {
      email: "nimal@example.com",
      fullName: "Nimal Silva",
      role: "sales_manager",
    });
    expect(assigned.role).toBe("sales_manager");

    const promoted = await updateStaffMemberRole(
      client,
      SUPER_ADMIN,
      assigned.id,
      "main_executive"
    );
    expect(promoted.role).toBe("main_executive");

    const deactivated = await setStaffMemberStatus(
      client,
      SUPER_ADMIN,
      assigned.id,
      false
    );
    expect(deactivated.isActive).toBe(false);

    // Super Admin cannot demote or deactivate themselves
    await expect(
      updateStaffMemberRole(client, SUPER_ADMIN, "staff-super", "admin")
    ).rejects.toThrowError(/cannot demote/);
    await expect(
      setStaffMemberStatus(client, SUPER_ADMIN, "staff-super", false)
    ).rejects.toThrowError(/cannot deactivate/);

    // Super Admin can configure packages while preserving dashboard rules
    const updatedCore = await updatePackageConfiguration(client, SUPER_ADMIN, {
      packageId: "core",
      maxCards: 2,
      allowedDesigns: ["signature-violet", "minimal-white"],
      allowQrDownload: true,
      allowSocialLinks: false,
      allowCustomSlug: true,
    });
    expect(updatedCore.allowCustomerDashboard).toBe(false);
    expect(updatedCore.maxCards).toBe(2);
    expect(updatedCore.allowSocialLinks).toBe(false);

    const managedPackages = await listManagedPackages(client, SUPER_ADMIN.role);
    expect(managedPackages).toHaveLength(4);
    expect(
      managedPackages.find((p) => p.packageId === "core-pro")?.allowCustomerDashboard
    ).toBe(true);

    expect(tables.admin_audit_logs.map((l) => l.action)).toEqual([
      "staff.assigned",
      "staff.role_updated",
      "staff.deactivated",
      "package.updated",
    ]);
  });

  it("verifies public card availability on publish/unpublish/deactivate, suspension blocks customer edits, package caps enforce on card creation, and all 7 roles + audit fields are enforced", async () => {
    const { client, tables } = createPhase3InMemorySupabase();

    // 1. Public card visibility reflects admin publish & active toggles
    expect(await getPublicCardBySlug(client, "ayesha-perera")).not.toBeNull();
    expect(await getPublicCardBySlug(client, "nimal-card")).toBeNull();

    // Admin deactivates card-1 -> public lookup hides it immediately
    await setAdminCardActiveStatus(client, MAIN_EXECUTIVE, "card-1", false);
    expect(await getPublicCardBySlug(client, "ayesha-perera")).toBeNull();

    // Reactivate -> visible again
    await setAdminCardActiveStatus(client, MAIN_EXECUTIVE, "card-1", true);
    expect(await getPublicCardBySlug(client, "ayesha-perera")).not.toBeNull();

    // Unpublish -> hidden again
    await setAdminCardPublishStatus(client, CREATOR, "card-1", false);
    expect(await getPublicCardBySlug(client, "ayesha-perera")).toBeNull();

    // 2. Suspending a customer blocks customer card creation
    await setCustomerAccessStatus(client, ADMIN, "prof-1", false);
    await expect(
      createDigitalCard(client, "cust-user-1", {
        title: "Blocked While Suspended",
        slug: "ayesha-second",
        designSlug: "signature-violet",
        isPublished: true,
        socialLinks: { instagram: "", facebook: "", linkedin: "", youtube: "" },
      })
    ).rejects.toThrowError("Your customer account is currently suspended.");

    // Reactivate customer
    await setCustomerAccessStatus(client, ADMIN, "prof-1", true);

    // 3. Super Admin restricts core-pro to 1 maxCard and 1 design -> customer hits limit & design guard
    await updatePackageConfiguration(client, SUPER_ADMIN, {
      packageId: "core-pro",
      maxCards: 1,
      allowedDesigns: ["signature-violet"],
      allowQrDownload: true,
      allowSocialLinks: true,
      allowCustomSlug: true,
    });

    await expect(
      createDigitalCard(client, "cust-user-1", {
        title: "Disallowed Design",
        slug: "ayesha-design-blocked",
        designSlug: "royal-gradient",
        isPublished: false,
        socialLinks: { instagram: "", facebook: "", linkedin: "", youtube: "" },
      })
    ).rejects.toThrowError(
      "Your current package does not permit the selected card design."
    );

    await expect(
      createDigitalCard(client, "cust-user-1", {
        title: "Over Limit Card",
        slug: "ayesha-over-limit",
        designSlug: "signature-violet",
        isPublished: false,
        socialLinks: { instagram: "", facebook: "", linkedin: "", youtube: "" },
      })
    ).rejects.toThrowError(
      "You have reached the maximum number of digital cards for your package."
    );

    // 4. Sales Manager can view customers & packages, but cannot mutate customers, cards, packages, or staff
    const salesCustomers = await listManagedCustomers(client, SALES_MANAGER.role);
    expect(salesCustomers).toHaveLength(2);
    const salesPackages = await listManagedPackages(client, SALES_MANAGER.role);
    expect(salesPackages).toHaveLength(4);
    await expect(
      setCustomerAccessStatus(client, SALES_MANAGER, "prof-1", false)
    ).rejects.toThrowError(/Forbidden/);
    await expect(
      setAdminCardPublishStatus(client, SALES_MANAGER, "card-1", true)
    ).rejects.toThrowError(/Forbidden/);
    await expect(
      updatePackageConfiguration(client, SALES_MANAGER, {
        packageId: "core",
        maxCards: 1,
        allowedDesigns: ["signature-violet"],
        allowQrDownload: true,
        allowSocialLinks: true,
        allowCustomSlug: true,
      })
    ).rejects.toThrowError(/Forbidden/);
    await expect(listStaffMembers(client, SALES_MANAGER.role)).rejects.toThrowError(
      /Forbidden/
    );

    // 5. Audit log metadata verification + unauthorized audit access rejection
    for (const role of [
      ADMIN.role,
      MAIN_EXECUTIVE.role,
      SALES_MANAGER.role,
      EMPLOYEE.role,
      CREATOR.role,
      CUSTOMER.role,
    ]) {
      await expect(getSuperAdminDashboardData(client, role)).rejects.toThrowError(
        /Forbidden/
      );
    }

    expect(tables.admin_audit_logs.length).toBeGreaterThanOrEqual(6);
    for (const log of tables.admin_audit_logs) {
      expect(typeof log.actor_user_id).toBe("string");
      expect(typeof log.actor_email).toBe("string");
      expect(typeof log.actor_role).toBe("string");
      expect(typeof log.action).toBe("string");
      expect(typeof log.target_type).toBe("string");
      expect(typeof log.target_id).toBe("string");
      expect(typeof log.created_at).toBe("string");
    }
  });
});
