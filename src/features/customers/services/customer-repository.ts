import type { SupabaseClient } from "@supabase/supabase-js";
import type { PackageTierId } from "@/constants";
import { recordAdminAuditLog } from "@/features/staff";
import { canAccessCustomerDashboard, hasPermission } from "@/lib/permissions";
import type { AuthenticatedUser, Database, UserRole } from "@/types";
import type {
  AdminCustomerRecord,
  CustomerCardSummary,
  CustomerFilterInput,
} from "../types";

export class CustomerRepositoryError extends Error {
  readonly code: string;

  constructor(message: string, code = "CUSTOMER_REPOSITORY_ERROR") {
    super(message);
    this.name = "CustomerRepositoryError";
    this.code = code;
  }
}

export async function listManagedCustomers(
  supabase: SupabaseClient<Database>,
  actorRole: UserRole,
  filter?: CustomerFilterInput
): Promise<AdminCustomerRecord[]> {
  if (!hasPermission(actorRole, "customers:view")) {
    throw new CustomerRepositoryError(
      "Forbidden: insufficient permissions to view customers.",
      "FORBIDDEN"
    );
  }

  const [{ data: profiles, error: profilesError }, { data: cards, error: cardsError }] =
    await Promise.all([
      supabase
        .from("customer_profiles")
        .select("*")
        .order("created_at", { ascending: false }),
      supabase
        .from("digital_cards")
        .select("id, user_id, slug, title, is_published, is_active, created_at")
        .order("created_at", { ascending: false }),
    ]);

  if (profilesError) {
    throw new CustomerRepositoryError(profilesError.message, "CUSTOMERS_FETCH_FAILED");
  }
  if (cardsError) {
    throw new CustomerRepositoryError(cardsError.message, "CARDS_FETCH_FAILED");
  }

  const cardsByUserId = new Map<string, CustomerCardSummary[]>();
  for (const card of cards ?? []) {
    const list = cardsByUserId.get(card.user_id) ?? [];
    list.push({
      id: card.id,
      slug: card.slug,
      title: card.title,
      isPublished: card.is_published,
      isActive: card.is_active,
      createdAt: card.created_at,
    });
    cardsByUserId.set(card.user_id, list);
  }

  let mapped: AdminCustomerRecord[] = (profiles ?? []).map((row) => ({
    id: row.id,
    userId: row.user_id,
    fullName: row.full_name,
    email: row.email,
    phone: row.phone,
    whatsapp: row.whatsapp,
    companyName: row.company_name,
    designation: row.designation,
    website: row.website,
    bio: row.bio,
    packageTier: row.package_tier,
    allowCustomerDashboard: canAccessCustomerDashboard(row.package_tier),
    isActive: row.is_active,
    suspendedAt: row.suspended_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    cards: cardsByUserId.get(row.user_id) ?? [],
  }));

  const search = filter?.query?.trim().toLowerCase();
  if (search) {
    mapped = mapped.filter(
      (customer) =>
        customer.fullName.toLowerCase().includes(search) ||
        customer.email.toLowerCase().includes(search) ||
        customer.companyName.toLowerCase().includes(search) ||
        customer.cards.some((c) => c.slug.toLowerCase().includes(search))
    );
  }

  if (filter?.packageTier && filter.packageTier !== "all") {
    mapped = mapped.filter((c) => c.packageTier === filter.packageTier);
  }

  if (filter?.status === "active") {
    mapped = mapped.filter((c) => c.isActive);
  } else if (filter?.status === "suspended") {
    mapped = mapped.filter((c) => !c.isActive);
  }

  return mapped;
}

export async function setCustomerAccessStatus(
  supabase: SupabaseClient<Database>,
  actor: Pick<AuthenticatedUser, "id" | "email" | "role">,
  profileId: string,
  isActive: boolean
): Promise<{ id: string; userId: string; isActive: boolean; suspendedAt: string | null }> {
  if (!hasPermission(actor.role, "customers:manage_status")) {
    throw new CustomerRepositoryError(
      "Forbidden: insufficient permissions to activate or suspend customers.",
      "FORBIDDEN"
    );
  }

  const suspendedAt = isActive ? null : new Date().toISOString();

  const { data: updated, error } = await supabase
    .from("customer_profiles")
    .update({
      is_active: isActive,
      suspended_at: suspendedAt,
    })
    .eq("id", profileId)
    .select("id, user_id, email, full_name, is_active, suspended_at")
    .maybeSingle();

  if (error) {
    throw new CustomerRepositoryError(error.message, "CUSTOMER_STATUS_UPDATE_FAILED");
  }
  if (!updated) {
    throw new CustomerRepositoryError("Customer profile not found.", "NOT_FOUND");
  }

  await recordAdminAuditLog(supabase, actor, {
    action: isActive ? "customer.activated" : "customer.suspended",
    targetType: "customer",
    targetId: updated.id,
    targetLabel: updated.email || updated.full_name || updated.user_id,
    details: { isActive, suspendedAt },
  });

  return {
    id: updated.id,
    userId: updated.user_id,
    isActive: updated.is_active,
    suspendedAt: updated.suspended_at,
  };
}

export async function updateCustomerPackageTier(
  supabase: SupabaseClient<Database>,
  actor: Pick<AuthenticatedUser, "id" | "email" | "role">,
  profileId: string,
  packageTier: PackageTierId
): Promise<{ id: string; userId: string; packageTier: PackageTierId }> {
  if (!hasPermission(actor.role, "customers:manage_package")) {
    throw new CustomerRepositoryError(
      "Forbidden: only Super Admin can change customer package tiers.",
      "FORBIDDEN"
    );
  }

  const { data: existing } = await supabase
    .from("customer_profiles")
    .select("package_tier")
    .eq("id", profileId)
    .maybeSingle();

  const { data: updated, error } = await supabase
    .from("customer_profiles")
    .update({ package_tier: packageTier })
    .eq("id", profileId)
    .select("id, user_id, email, full_name, package_tier")
    .maybeSingle();

  if (error) {
    throw new CustomerRepositoryError(error.message, "CUSTOMER_PACKAGE_UPDATE_FAILED");
  }
  if (!updated) {
    throw new CustomerRepositoryError("Customer profile not found.", "NOT_FOUND");
  }

  await recordAdminAuditLog(supabase, actor, {
    action: "customer.package_updated",
    targetType: "customer",
    targetId: updated.id,
    targetLabel: updated.email || updated.full_name || updated.user_id,
    details: {
      previousPackageTier: existing?.package_tier ?? null,
      nextPackageTier: packageTier,
    },
  });

  return {
    id: updated.id,
    userId: updated.user_id,
    packageTier: updated.package_tier,
  };
}
