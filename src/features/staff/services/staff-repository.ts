import type { SupabaseClient } from "@supabase/supabase-js";
import { PACKAGE_TIERS, type PackageTierId } from "@/constants";
import {
  canAccessCustomerDashboard,
  hasPermission,
  isValidStaffRole,
} from "@/lib/permissions";
import type { AuthenticatedUser, Database, StaffRole, UserRole } from "@/types";
import type { AssignStaffInput } from "../schemas";
import type {
  AdminDashboardStats,
  AuditLogRecord,
  CustomerActivityItem,
  StaffMemberContract,
  SuperAdminDashboardStats,
} from "../types";
import { recordAdminAuditLog } from "./audit-logger";

export class StaffRepositoryError extends Error {
  readonly code: string;

  constructor(message: string, code = "STAFF_REPOSITORY_ERROR") {
    super(message);
    this.name = "StaffRepositoryError";
    this.code = code;
  }
}

function mapStaffRow(
  row: Database["public"]["Tables"]["staff_members"]["Row"]
): StaffMemberContract {
  return {
    id: row.id,
    userId: row.user_id,
    email: row.email,
    fullName: row.full_name,
    role: row.role,
    isActive: row.is_active,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapAuditLogRow(
  row: Database["public"]["Tables"]["admin_audit_logs"]["Row"]
): AuditLogRecord {
  return {
    id: row.id,
    actorUserId: row.actor_user_id,
    actorEmail: row.actor_email,
    actorRole: row.actor_role,
    action: row.action,
    targetType: row.target_type,
    targetId: row.target_id,
    targetLabel: row.target_label,
    details: row.details,
    createdAt: row.created_at,
  };
}

function buildRecentCustomerActivities(
  profiles: Array<{
    id: string;
    full_name: string;
    email: string;
    package_tier: PackageTierId;
    created_at: string;
    updated_at: string;
  }>,
  cards: Array<{
    id: string;
    title: string;
    slug: string;
    is_published: boolean;
    created_at: string;
    updated_at: string;
  }>
): CustomerActivityItem[] {
  const items: CustomerActivityItem[] = [];

  for (const profile of profiles) {
    const label = profile.full_name || profile.email || "Customer account";
    items.push({
      id: `reg-${profile.id}`,
      type: "customer_registered",
      title: `${label} registered`,
      subtitle: `Package: ${profile.package_tier.toUpperCase()}`,
      timestamp: profile.created_at,
    });

    if (profile.updated_at !== profile.created_at) {
      items.push({
        id: `prof-${profile.id}`,
        type: "profile_updated",
        title: `${label} updated profile`,
        subtitle: profile.email || "Profile details updated",
        timestamp: profile.updated_at,
      });
    }
  }

  for (const card of cards) {
    items.push({
      id: `card-${card.id}`,
      type: card.is_published ? "card_published" : "card_created",
      title: card.is_published
        ? `Card "${card.title}" is published`
        : `Card "${card.title}" created`,
      subtitle: `/card/${card.slug}`,
      timestamp: card.updated_at || card.created_at,
    });
  }

  return items
    .sort((a, b) => b.timestamp.localeCompare(a.timestamp))
    .slice(0, 12);
}

export async function getSuperAdminDashboardData(
  supabase: SupabaseClient<Database>,
  actorRole: UserRole
): Promise<SuperAdminDashboardStats> {
  if (!hasPermission(actorRole, "super_admin:dashboard")) {
    throw new StaffRepositoryError(
      "Forbidden: Super Admin permission required.",
      "FORBIDDEN"
    );
  }

  const [
    { data: profiles, error: profilesError },
    { data: cards, error: cardsError },
    { data: staffRows, error: staffError },
    { data: auditRows, error: auditError },
  ] = await Promise.all([
    supabase
      .from("customer_profiles")
      .select("id, full_name, email, package_tier, is_active, created_at, updated_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("digital_cards")
      .select("id, title, slug, is_published, is_active, created_at, updated_at")
      .order("updated_at", { ascending: false }),
    supabase
      .from("staff_members")
      .select("id, is_active")
      .order("created_at", { ascending: false }),
    supabase
      .from("admin_audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  if (profilesError) {
    throw new StaffRepositoryError(profilesError.message, "PROFILES_FETCH_FAILED");
  }
  if (cardsError) {
    throw new StaffRepositoryError(cardsError.message, "CARDS_FETCH_FAILED");
  }
  if (staffError) {
    throw new StaffRepositoryError(staffError.message, "STAFF_FETCH_FAILED");
  }
  if (auditError) {
    throw new StaffRepositoryError(auditError.message, "AUDIT_FETCH_FAILED");
  }

  const profileList = profiles ?? [];
  const cardList = cards ?? [];
  const staffList = staffRows ?? [];

  const tierCounts = new Map<PackageTierId, number>(
    PACKAGE_TIERS.map((tier) => [tier.id, 0])
  );
  let activeCustomers = 0;
  let suspendedCustomers = 0;

  for (const profile of profileList) {
    if (profile.is_active) {
      activeCustomers += 1;
    } else {
      suspendedCustomers += 1;
    }
    tierCounts.set(
      profile.package_tier,
      (tierCounts.get(profile.package_tier) ?? 0) + 1
    );
  }

  let publishedCards = 0;
  let unpublishedCards = 0;
  let inactiveCards = 0;

  for (const card of cardList) {
    if (!card.is_active) {
      inactiveCards += 1;
    }
    if (card.is_published) {
      publishedCards += 1;
    } else {
      unpublishedCards += 1;
    }
  }

  const activeStaff = staffList.filter((member) => member.is_active).length;

  return {
    totalCustomers: profileList.length,
    activeCustomers,
    suspendedCustomers,
    totalCards: cardList.length,
    publishedCards,
    unpublishedCards,
    inactiveCards,
    totalStaff: staffList.length,
    activeStaff,
    packageBreakdown: PACKAGE_TIERS.map((tier) => ({
      packageId: tier.id,
      name: tier.name,
      count: tierCounts.get(tier.id) ?? 0,
      allowCustomerDashboard: canAccessCustomerDashboard(tier.id),
    })),
    recentCustomerActivities: buildRecentCustomerActivities(profileList, cardList),
    recentAuditLogs: (auditRows ?? []).map(mapAuditLogRow),
  };
}

export async function getAdminDashboardData(
  supabase: SupabaseClient<Database>,
  actorRole: UserRole
): Promise<AdminDashboardStats> {
  if (!hasPermission(actorRole, "admin:dashboard")) {
    throw new StaffRepositoryError(
      "Forbidden: Admin portal permission required.",
      "FORBIDDEN"
    );
  }

  const canViewCustomers = hasPermission(actorRole, "customers:view");

  const [profilesRes, cardsRes] = await Promise.all([
    canViewCustomers
      ? supabase
          .from("customer_profiles")
          .select("id, full_name, email, package_tier, is_active, created_at, updated_at")
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: null, error: null }),
    supabase
      .from("digital_cards")
      .select("id, title, slug, is_published, is_active, created_at, updated_at")
      .order("updated_at", { ascending: false }),
  ]);

  if (profilesRes.error) {
    throw new StaffRepositoryError(
      profilesRes.error.message,
      "PROFILES_FETCH_FAILED"
    );
  }
  if (cardsRes.error) {
    throw new StaffRepositoryError(cardsRes.error.message, "CARDS_FETCH_FAILED");
  }

  const profiles = profilesRes.data ?? [];
  const cards = cardsRes.data ?? [];

  return {
    totalCustomers: canViewCustomers ? profiles.length : null,
    activeCustomers: canViewCustomers
      ? profiles.filter((p) => p.is_active).length
      : null,
    totalCards: cards.length,
    publishedCards: cards.filter((c) => c.is_published).length,
    unpublishedCards: cards.filter((c) => !c.is_published).length,
    recentActivities: buildRecentCustomerActivities(
      canViewCustomers ? profiles : [],
      cards
    ),
  };
}

export async function listStaffMembers(
  supabase: SupabaseClient<Database>,
  actorRole: UserRole
): Promise<StaffMemberContract[]> {
  if (!hasPermission(actorRole, "staff:view")) {
    throw new StaffRepositoryError(
      "Forbidden: Only Super Admin can view staff members.",
      "FORBIDDEN"
    );
  }

  const { data, error } = await supabase
    .from("staff_members")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    throw new StaffRepositoryError(error.message, "STAFF_LIST_FAILED");
  }

  return (data ?? []).map(mapStaffRow);
}

export interface ExternalUserResolution {
  userId: string;
  email: string;
  fullName?: string;
}

export async function assignStaffMemberByEmail(
  supabase: SupabaseClient<Database>,
  actor: Pick<AuthenticatedUser, "id" | "email" | "role">,
  input: AssignStaffInput,
  resolveExternalUser?: (email: string) => Promise<ExternalUserResolution | null>
): Promise<StaffMemberContract> {
  if (!hasPermission(actor.role, "staff:manage")) {
    throw new StaffRepositoryError(
      "Forbidden: Only Super Admin can assign staff roles.",
      "FORBIDDEN"
    );
  }

  if (!isValidStaffRole(input.role)) {
    throw new StaffRepositoryError("Invalid staff role.", "INVALID_ROLE");
  }

  const normalizedEmail = input.email.trim().toLowerCase();

  // 1. Check existing staff record by email
  const { data: existingStaffRows, error: staffLookupError } = await supabase
    .from("staff_members")
    .select("*")
    .ilike("email", normalizedEmail)
    .limit(1);

  if (staffLookupError) {
    throw new StaffRepositoryError(staffLookupError.message, "STAFF_LOOKUP_FAILED");
  }

  let targetUserId = existingStaffRows?.[0]?.user_id ?? null;
  let resolvedName = input.fullName?.trim() || existingStaffRows?.[0]?.full_name || "";

  // 2. Check customer_profiles by email
  if (!targetUserId) {
    const { data: profileRows, error: profileError } = await supabase
      .from("customer_profiles")
      .select("user_id, full_name, email")
      .ilike("email", normalizedEmail)
      .limit(1);

    if (profileError) {
      throw new StaffRepositoryError(profileError.message, "USER_LOOKUP_FAILED");
    }

    if (profileRows?.[0]) {
      targetUserId = profileRows[0].user_id;
      if (!resolvedName) {
        resolvedName = profileRows[0].full_name;
      }
    }
  }

  // 3. Optional server-only fallback (when service-role lookup callback is supplied)
  if (!targetUserId && resolveExternalUser) {
    const resolved = await resolveExternalUser(normalizedEmail);
    if (resolved) {
      targetUserId = resolved.userId;
      if (!resolvedName && resolved.fullName) {
        resolvedName = resolved.fullName;
      }
    }
  }

  if (!targetUserId) {
    throw new StaffRepositoryError(
      "No registered Supabase Auth account found for that email. Ask the user to register first.",
      "USER_NOT_FOUND"
    );
  }

  if (targetUserId === actor.id && input.role !== "super_admin") {
    throw new StaffRepositoryError(
      "Super Admin cannot demote themselves.",
      "SELF_DEMOTION_FORBIDDEN"
    );
  }

  const { data: savedRow, error: upsertError } = await supabase
    .from("staff_members")
    .upsert(
      {
        user_id: targetUserId,
        email: normalizedEmail,
        full_name: resolvedName,
        role: input.role,
        is_active: true,
        created_by: actor.id,
      },
      { onConflict: "user_id" }
    )
    .select("*")
    .single();

  if (upsertError || !savedRow) {
    throw new StaffRepositoryError(
      upsertError?.message ?? "Failed to assign staff role.",
      "STAFF_UPSERT_FAILED"
    );
  }

  await recordAdminAuditLog(supabase, actor, {
    action: "staff.assigned",
    targetType: "staff_member",
    targetId: savedRow.id,
    targetLabel: normalizedEmail,
    details: { role: input.role, userId: targetUserId },
  });

  return mapStaffRow(savedRow);
}

export async function updateStaffMemberRole(
  supabase: SupabaseClient<Database>,
  actor: Pick<AuthenticatedUser, "id" | "email" | "role">,
  staffId: string,
  nextRole: StaffRole
): Promise<StaffMemberContract> {
  if (!hasPermission(actor.role, "staff:manage")) {
    throw new StaffRepositoryError(
      "Forbidden: Only Super Admin can update staff roles.",
      "FORBIDDEN"
    );
  }

  const { data: existing, error: fetchError } = await supabase
    .from("staff_members")
    .select("*")
    .eq("id", staffId)
    .maybeSingle();

  if (fetchError) {
    throw new StaffRepositoryError(fetchError.message, "STAFF_LOOKUP_FAILED");
  }
  if (!existing) {
    throw new StaffRepositoryError("Staff member not found.", "NOT_FOUND");
  }

  if (existing.user_id === actor.id && nextRole !== "super_admin") {
    throw new StaffRepositoryError(
      "Super Admin cannot demote themselves.",
      "SELF_DEMOTION_FORBIDDEN"
    );
  }

  const { data: updated, error: updateError } = await supabase
    .from("staff_members")
    .update({ role: nextRole })
    .eq("id", staffId)
    .select("*")
    .single();

  if (updateError || !updated) {
    throw new StaffRepositoryError(
      updateError?.message ?? "Failed to update staff role.",
      "STAFF_UPDATE_FAILED"
    );
  }

  await recordAdminAuditLog(supabase, actor, {
    action: "staff.role_updated",
    targetType: "staff_member",
    targetId: updated.id,
    targetLabel: updated.email,
    details: { previousRole: existing.role, nextRole },
  });

  return mapStaffRow(updated);
}

export async function setStaffMemberStatus(
  supabase: SupabaseClient<Database>,
  actor: Pick<AuthenticatedUser, "id" | "email" | "role">,
  staffId: string,
  isActive: boolean
): Promise<StaffMemberContract> {
  if (!hasPermission(actor.role, "staff:manage")) {
    throw new StaffRepositoryError(
      "Forbidden: Only Super Admin can activate or deactivate staff.",
      "FORBIDDEN"
    );
  }

  const { data: existing, error: fetchError } = await supabase
    .from("staff_members")
    .select("*")
    .eq("id", staffId)
    .maybeSingle();

  if (fetchError) {
    throw new StaffRepositoryError(fetchError.message, "STAFF_LOOKUP_FAILED");
  }
  if (!existing) {
    throw new StaffRepositoryError("Staff member not found.", "NOT_FOUND");
  }

  if (existing.user_id === actor.id && !isActive) {
    throw new StaffRepositoryError(
      "Super Admin cannot deactivate themselves.",
      "SELF_DEACTIVATION_FORBIDDEN"
    );
  }

  const { data: updated, error: updateError } = await supabase
    .from("staff_members")
    .update({ is_active: isActive })
    .eq("id", staffId)
    .select("*")
    .single();

  if (updateError || !updated) {
    throw new StaffRepositoryError(
      updateError?.message ?? "Failed to update staff status.",
      "STAFF_STATUS_FAILED"
    );
  }

  await recordAdminAuditLog(supabase, actor, {
    action: isActive ? "staff.activated" : "staff.deactivated",
    targetType: "staff_member",
    targetId: updated.id,
    targetLabel: updated.email,
    details: { isActive },
  });

  return mapStaffRow(updated);
}
