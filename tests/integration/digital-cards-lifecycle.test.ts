import { describe, expect, it } from "vitest";
import type { SupabaseClient } from "@supabase/supabase-js";
import { CARD_DESIGNS } from "@/constants";
import {
  RepositoryError,
  createDigitalCard,
  generateVCard,
  getCustomerWorkspace,
  getPublicCardBySlug,
  setCardPublishStatus,
  updateDigitalCard,
  uploadProfilePhoto,
  upsertCustomerProfile,
} from "@/features/digital-cards";
import type { Database } from "@/types";

type TableName = keyof Database["public"]["Tables"];
type AnyRow = Record<string, unknown>;

function createInMemorySupabaseMock(actingUserId: string | null) {
  const tables: Record<TableName, AnyRow[]> = {
    card_designs: CARD_DESIGNS.map((d, index) => ({
      id: `design-${index + 1}`,
      slug: d.id,
      name: d.name,
      description: d.description,
      is_active: true,
      sort_order: index + 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    })),
    customer_profiles: [],
    digital_cards: [],
    card_social_links: [],
    package_configs: [],
    staff_members: [],
    admin_audit_logs: [],
  };

  const storageFiles = new Map<string, { contentType: string; bytes: number }>();
  let idCounter = 1;

  function buildQuery(table: TableName) {
    const filters: Array<(row: AnyRow) => boolean> = [];
    let orderKey: string | null = null;
    let orderAsc = true;
    let operation: "select" | "insert" | "update" | "upsert" | "delete" = "select";
    let payload: AnyRow | AnyRow[] | null = null;
    let onConflict: string | null = null;
    let headOnly = false;
    let expectCount = false;

    const execute = async (): Promise<{
      data: AnyRow | AnyRow[] | null;
      error: { message: string; code?: string } | null;
      count?: number;
    }> => {
      const now = new Date().toISOString();

      if (operation === "select") {
        let rows = tables[table].filter((r) => filters.every((fn) => fn(r)));
        if (orderKey) {
          rows = [...rows].sort((a, b) => {
            const av = String(a[orderKey!] ?? "");
            const bv = String(b[orderKey!] ?? "");
            return orderAsc ? av.localeCompare(bv) : bv.localeCompare(av);
          });
        }
        return {
          data: headOnly ? null : rows.map((r) => ({ ...r })),
          error: null,
          count: expectCount ? rows.length : undefined,
        };
      }

      if (operation === "insert") {
        const items = Array.isArray(payload) ? payload : [payload!];
        const inserted: AnyRow[] = [];
        for (const item of items) {
          if (
            table === "digital_cards" &&
            tables.digital_cards.some((c) => c.slug === item.slug)
          ) {
            return {
              data: null,
              error: { message: "duplicate key value violates unique constraint", code: "23505" },
            };
          }
          const row: AnyRow = {
            id: `${table}-${idCounter++}`,
            created_at: now,
            updated_at: now,
            package_tier: "core",
            ...item,
          };
          tables[table].push(row);
          inserted.push({ ...row });
        }
        return { data: inserted, error: null };
      }

      if (operation === "upsert") {
        const items = Array.isArray(payload) ? payload : [payload!];
        const conflictCols = (onConflict ?? "id").split(",").map((s) => s.trim());
        const saved: AnyRow[] = [];

        for (const item of items) {
          const existing = tables[table].find((row) =>
            conflictCols.every((col) => row[col] === item[col])
          );
          if (existing) {
            Object.assign(existing, item, { updated_at: now });
            saved.push({ ...existing });
          } else {
            const row: AnyRow = {
              id: `${table}-${idCounter++}`,
              created_at: now,
              updated_at: now,
              ...(table === "customer_profiles" ? { package_tier: "core", full_name: "", designation: "", company_name: "", avatar_url: null, avatar_path: null, phone: "", whatsapp: "", email: "", website: "", address: "", bio: "" } : {}),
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
          const updateObj = payload && !Array.isArray(payload) ? payload : null;
          if (
            table === "digital_cards" &&
            updateObj &&
            typeof updateObj.slug === "string" &&
            tables.digital_cards.some(
              (c) => c.slug === updateObj.slug && c.id !== row.id
            )
          ) {
            return {
              data: null,
              error: { message: "duplicate slug", code: "23505" },
            };
          }
          Object.assign(row, updateObj ?? {}, { updated_at: now });
        }
        return { data: matching.map((r) => ({ ...r })), error: null };
      }

      if (operation === "delete") {
        const remaining: AnyRow[] = [];
        const deleted: AnyRow[] = [];
        for (const row of tables[table]) {
          if (filters.every((fn) => fn(row))) {
            deleted.push({ ...row });
          } else {
            remaining.push(row);
          }
        }
        tables[table] = remaining;
        return { data: deleted, error: null };
      }

      return { data: null, error: null };
    };

    const builder = {
      select(_cols?: string, opts?: { count?: "exact"; head?: boolean }) {
        if (opts?.count) expectCount = true;
        if (opts?.head) headOnly = true;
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
      delete() {
        operation = "delete";
        return builder;
      },
      eq(col: string, val: unknown) {
        filters.push((row) => row[col] === val);
        return builder;
      },
      in(col: string, vals: unknown[]) {
        filters.push((row) => vals.includes(row[col]));
        return builder;
      },
      order(col: string, opts?: { ascending?: boolean }) {
        orderKey = col;
        orderAsc = opts?.ascending ?? true;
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
        if (res.error) return { data: null, error: res.error };
        if (!rows[0]) {
          return { data: null, error: { message: "Row not found" } };
        }
        return { data: rows[0], error: null };
      },
      then<TResult1 = unknown, TResult2 = never>(
        onfulfilled?: ((value: Awaited<ReturnType<typeof execute>>) => TResult1 | PromiseLike<TResult1>) | null,
        onrejected?: ((reason: unknown) => TResult2 | PromiseLike<TResult2>) | null
      ) {
        return execute().then(onfulfilled, onrejected);
      },
    };

    return builder;
  }

  const client = {
    from: (table: TableName) => buildQuery(table),
    storage: {
      from: (bucket: string) => ({
        async upload(path: string, buf: ArrayBuffer, opts: { contentType: string }) {
          if (!actingUserId || !path.startsWith(`${actingUserId}/`)) {
            return { data: null, error: { message: "Storage RLS violation" } };
          }
          storageFiles.set(`${bucket}/${path}`, {
            contentType: opts.contentType,
            bytes: buf.byteLength,
          });
          return { data: { path }, error: null };
        },
        getPublicUrl(path: string) {
          return {
            data: {
              publicUrl: `https://demo.supabase.co/storage/v1/object/public/${bucket}/${path}`,
            },
          };
        },
        async remove(paths: string[]) {
          for (const path of paths) {
            storageFiles.delete(`${bucket}/${path}`);
          }
          return { data: [], error: null };
        },
      }),
    },
  };

  return {
    asClient: () => client as unknown as SupabaseClient<Database>,
    withUser: (nextUserId: string | null) => {
      actingUserId = nextUserId;
      return client as unknown as SupabaseClient<Database>;
    },
    tables,
    storageFiles,
  };
}

describe("Digital card lifecycle, publishing & ownership isolation", () => {
  it("supports Core Pro/Select lifecycle, photo replacement, inactive/unpublished isolation, and blocks Core/Core Plus and cross-customer edits", async () => {
    const env = createInMemorySupabaseMock("customer-a");
    const supabaseA = env.asClient();

    // 0. Core customer without dashboard access is blocked on server mutations
    await upsertCustomerProfile(env.withUser("core-user"), "core-user", {
      fullName: "Core User",
      designation: "",
      companyName: "",
      phone: "",
      whatsapp: "",
      email: "",
      website: "",
      address: "",
      bio: "",
    });
    await expect(
      createDigitalCard(env.withUser("core-user"), "core-user", {
        title: "Blocked Core Card",
        slug: "blocked-core",
        designSlug: "signature-violet",
        isPublished: false,
        socialLinks: { instagram: "", facebook: "", linkedin: "", youtube: "" },
      })
    ).rejects.toThrowError("Your current package does not include Customer Dashboard access.");

    // 1. Save Customer A profile (provisioned as core-pro by backend)
    const profileA = await upsertCustomerProfile(env.withUser("customer-a"), "customer-a", {
      fullName: "Ayesha Perera",
      designation: "Founder",
      companyName: "TapToSaveMe",
      phone: "+94771234567",
      whatsapp: "+94771234567",
      email: "ayesha@taptosaveme.com",
      website: "https://taptosaveme.com",
      address: "Colombo",
      bio: "Smart NFC identity",
    });
    const storedProfileA = env.tables.customer_profiles.find(
      (p) => p.id === profileA.id
    );
    if (storedProfileA) {
      storedProfileA.package_tier = "core-pro";
    }
    expect(profileA.fullName).toBe("Ayesha Perera");

    // 2. Upload and replace profile photo
    const firstPhoto = await uploadProfilePhoto(supabaseA, "customer-a", {
      name: "avatar-old.png",
      type: "image/png",
      size: 128,
      arrayBuffer: async () => new Uint8Array([1, 2, 3, 4]).buffer,
    });
    expect(env.storageFiles.has(`profile-photos/${firstPhoto.avatarPath}`)).toBe(true);

    const photoResult = await uploadProfilePhoto(supabaseA, "customer-a", {
      name: "avatar.png",
      type: "image/png",
      size: 128,
      arrayBuffer: async () => new Uint8Array([5, 6, 7, 8]).buffer,
    });
    expect(photoResult.avatarPath).toMatch(/^customer-a\/avatar-\d+\.png$/);
    expect(photoResult.avatarUrl).toContain("profile-photos/customer-a/");
    if (firstPhoto.avatarPath !== photoResult.avatarPath) {
      expect(env.storageFiles.has(`profile-photos/${firstPhoto.avatarPath}`)).toBe(false);
    }

    // 3. Create unpublished card
    const createdCard = await createDigitalCard(supabaseA, "customer-a", {
      title: "Ayesha Primary",
      slug: "ayesha-perera",
      designSlug: "signature-violet",
      isPublished: false,
      socialLinks: {
        instagram: "https://instagram.com/ayesha",
        facebook: "",
        linkedin: "https://linkedin.com/in/ayesha",
        youtube: "",
      },
    });
    expect(createdCard.isPublished).toBe(false);

    // 4. Unpublished cards must NOT be publicly accessible
    const hiddenCard = await getPublicCardBySlug(supabaseA, "ayesha-perera");
    expect(hiddenCard).toBeNull();

    // 5. Edit card design & title
    const editedCard = await updateDigitalCard(
      supabaseA,
      "customer-a",
      createdCard.id,
      {
        title: "Ayesha Executive",
        slug: "ayesha-perera",
        designSlug: "royal-gradient",
        isPublished: false,
        socialLinks: {
          instagram: "https://instagram.com/ayesha",
          facebook: "https://facebook.com/ayesha",
          linkedin: "https://linkedin.com/in/ayesha",
          youtube: "",
        },
      }
    );
    expect(editedCard.title).toBe("Ayesha Executive");
    expect(editedCard.designSlug).toBe("royal-gradient");
    expect(editedCard.socialLinks.facebook).toBe("https://facebook.com/ayesha");

    // 6. Publish card -> public lookup succeeds with public URL + photo + vCard
    const publishedCard = await setCardPublishStatus(
      supabaseA,
      "customer-a",
      editedCard.id,
      true
    );
    expect(publishedCard.isPublished).toBe(true);

    const publicView = await getPublicCardBySlug(
      env.withUser(null),
      "ayesha-perera"
    );
    expect(publicView).not.toBeNull();
    expect(publicView?.slug).toBe("ayesha-perera");
    expect(publicView?.publicUrl).toContain("/card/ayesha-perera");
    expect(publicView?.profile.avatarUrl).toBe(photoResult.avatarUrl);
    expect(publicView?.designSlug).toBe("royal-gradient");

    const vcard = generateVCard(publicView!);
    expect(vcard).toContain("FN:Ayesha Perera");
    expect(vcard).toContain("URL;TYPE=DIGITAL-CARD:");

    // 7. Customer B CANNOT edit or unpublish Customer A's card
    const supabaseB = env.withUser("customer-b");
    await expect(
      updateDigitalCard(supabaseB, "customer-b", createdCard.id, {
        title: "Hijacked",
        slug: "ayesha-perera",
        designSlug: "minimal-white",
        isPublished: false,
        socialLinks: {
          instagram: "",
          facebook: "",
          linkedin: "",
          youtube: "",
        },
      })
    ).rejects.toThrowError(RepositoryError);

    await expect(
      setCardPublishStatus(supabaseB, "customer-b", createdCard.id, false)
    ).rejects.toThrowError("Digital card not found or access denied.");

    // 8. Customer A's workspace only shows Customer A's cards
    const workspaceA = await getCustomerWorkspace(
      env.withUser("customer-a"),
      "customer-a"
    );
    const workspaceB = await getCustomerWorkspace(
      env.withUser("customer-b"),
      "customer-b"
    );
    expect(workspaceA.cards).toHaveLength(1);
    expect(workspaceB.cards).toHaveLength(0);

    // 9. Inactive cards are NOT publicly accessible even when published
    const storedCard = env.tables.digital_cards.find((c) => c.id === createdCard.id);
    if (storedCard) {
      storedCard.is_active = false;
    }
    const inactivePublicView = await getPublicCardBySlug(
      env.withUser(null),
      "ayesha-perera"
    );
    expect(inactivePublicView).toBeNull();
  });
});
