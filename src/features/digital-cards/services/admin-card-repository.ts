import type { SupabaseClient } from "@supabase/supabase-js";
import { CARD_DESIGNS, type CardDesignId, type PackageTierId } from "@/constants";
import { recordAdminAuditLog } from "@/features/staff";
import { hasPermission } from "@/lib/permissions";
import { buildPublicCardUrl } from "@/lib/utils";
import type { AuthenticatedUser, Database, UserRole } from "@/types";
import type {
  AdminDigitalCardRecord,
  PublicDigitalCard,
  SocialLinksMap,
} from "../types";
import { RepositoryError } from "./card-repository";

const VALID_DESIGN_IDS = new Set<CardDesignId>(CARD_DESIGNS.map((d) => d.id));

function toCardDesignId(slug: string): CardDesignId {
  return VALID_DESIGN_IDS.has(slug as CardDesignId)
    ? (slug as CardDesignId)
    : "signature-violet";
}

export interface AdminCardFilterInput {
  query?: string;
  publishStatus?: "all" | "published" | "unpublished";
  activeStatus?: "all" | "active" | "inactive";
}

export async function listAdminDigitalCards(
  supabase: SupabaseClient<Database>,
  actorRole: UserRole,
  filter?: AdminCardFilterInput
): Promise<AdminDigitalCardRecord[]> {
  if (!hasPermission(actorRole, "cards:view")) {
    throw new RepositoryError(
      "Forbidden: insufficient permissions to view digital cards.",
      "FORBIDDEN"
    );
  }

  const canViewCustomers = hasPermission(actorRole, "customers:view");

  const [cardsRes, designsRes, profilesRes] = await Promise.all([
    supabase
      .from("digital_cards")
      .select(
        "id, profile_id, design_id, slug, title, is_published, is_active, created_at, updated_at"
      )
      .order("updated_at", { ascending: false }),
    supabase.from("card_designs").select("id, slug, name"),
    canViewCustomers
      ? supabase.from("customer_profiles").select("id, full_name, package_tier")
      : Promise.resolve({ data: null, error: null }),
  ]);

  if (cardsRes.error) {
    throw new RepositoryError(cardsRes.error.message, "CARDS_FETCH_FAILED");
  }
  if (designsRes.error) {
    throw new RepositoryError(designsRes.error.message, "DESIGNS_FETCH_FAILED");
  }
  if (profilesRes.error) {
    throw new RepositoryError(profilesRes.error.message, "PROFILES_FETCH_FAILED");
  }

  const designById = new Map<string, { slug: CardDesignId; name: string }>();
  for (const design of designsRes.data ?? []) {
    designById.set(design.id, {
      slug: toCardDesignId(design.slug),
      name: design.name,
    });
  }

  const ownerByProfileId = new Map<
    string,
    { fullName: string; packageTier: PackageTierId }
  >();
  for (const profile of profilesRes.data ?? []) {
    ownerByProfileId.set(profile.id, {
      fullName: profile.full_name,
      packageTier: profile.package_tier,
    });
  }

  let mapped: AdminDigitalCardRecord[] = (cardsRes.data ?? []).map((card) => {
    const design = designById.get(card.design_id);
    const owner = canViewCustomers
      ? ownerByProfileId.get(card.profile_id)
      : undefined;

    return {
      id: card.id,
      slug: card.slug,
      title: card.title,
      designSlug: design?.slug ?? "signature-violet",
      designName: design?.name ?? "Signature Violet",
      ownerName: owner ? owner.fullName || null : null,
      ownerPackageTier: owner?.packageTier ?? null,
      isPublished: card.is_published,
      isActive: card.is_active,
      createdAt: card.created_at,
      updatedAt: card.updated_at,
    };
  });

  const search = filter?.query?.trim().toLowerCase();
  if (search) {
    mapped = mapped.filter(
      (card) =>
        card.slug.toLowerCase().includes(search) ||
        card.title.toLowerCase().includes(search) ||
        (card.ownerName ?? "").toLowerCase().includes(search)
    );
  }

  if (filter?.publishStatus === "published") {
    mapped = mapped.filter((card) => card.isPublished);
  } else if (filter?.publishStatus === "unpublished") {
    mapped = mapped.filter((card) => !card.isPublished);
  }

  if (filter?.activeStatus === "active") {
    mapped = mapped.filter((card) => card.isActive);
  } else if (filter?.activeStatus === "inactive") {
    mapped = mapped.filter((card) => !card.isActive);
  }

  return mapped;
}

export async function getAdminCardPreview(
  supabase: SupabaseClient<Database>,
  actorRole: UserRole,
  cardId: string
): Promise<PublicDigitalCard | null> {
  if (!hasPermission(actorRole, "cards:view")) {
    throw new RepositoryError(
      "Forbidden: insufficient permissions to preview digital cards.",
      "FORBIDDEN"
    );
  }

  const { data: card, error: cardError } = await supabase
    .from("digital_cards")
    .select("id, profile_id, design_id, slug, title, is_published, is_active")
    .eq("id", cardId)
    .maybeSingle();

  if (cardError) {
    throw new RepositoryError(cardError.message, "CARD_PREVIEW_FAILED");
  }
  if (!card) {
    return null;
  }

  const canViewProfile =
    hasPermission(actorRole, "customers:view") ||
    (card.is_published && card.is_active);

  const [designRes, socialRes, profileRes] = await Promise.all([
    supabase
      .from("card_designs")
      .select("slug")
      .eq("id", card.design_id)
      .maybeSingle(),
    supabase
      .from("card_social_links")
      .select("platform, url")
      .eq("card_id", card.id),
    canViewProfile
      ? supabase
          .from("customer_profiles")
          .select(
            "full_name, designation, company_name, avatar_url, phone, whatsapp, email, website, address, bio"
          )
          .eq("id", card.profile_id)
          .maybeSingle()
      : Promise.resolve({ data: null, error: null }),
  ]);

  const socialLinks: SocialLinksMap = {
    instagram: "",
    facebook: "",
    linkedin: "",
    youtube: "",
  };
  for (const row of socialRes.data ?? []) {
    socialLinks[row.platform] = row.url;
  }

  const profile = profileRes.data;

  return {
    id: card.id,
    slug: card.slug,
    title: card.title,
    designSlug: toCardDesignId(designRes.data?.slug ?? "signature-violet"),
    publicUrl: buildPublicCardUrl(card.slug),
    profile: {
      fullName: profile?.full_name ?? card.title,
      designation: profile?.designation ?? "",
      companyName: profile?.company_name ?? "",
      avatarUrl: profile?.avatar_url ?? null,
      phone: profile?.phone ?? "",
      whatsapp: profile?.whatsapp ?? "",
      email: profile?.email ?? "",
      website: profile?.website ?? "",
      address: profile?.address ?? "",
      bio: profile?.bio ?? "",
    },
    socialLinks,
  };
}

export async function setAdminCardPublishStatus(
  supabase: SupabaseClient<Database>,
  actor: Pick<AuthenticatedUser, "id" | "email" | "role">,
  cardId: string,
  isPublished: boolean
): Promise<{ id: string; slug: string; isPublished: boolean }> {
  if (!hasPermission(actor.role, "cards:publish")) {
    throw new RepositoryError(
      "Forbidden: insufficient permissions to publish or unpublish cards.",
      "FORBIDDEN"
    );
  }

  const { data: updated, error } = await supabase
    .from("digital_cards")
    .update({ is_published: isPublished })
    .eq("id", cardId)
    .select("id, slug, title, is_published")
    .maybeSingle();

  if (error) {
    throw new RepositoryError(error.message, "CARD_PUBLISH_UPDATE_FAILED");
  }
  if (!updated) {
    throw new RepositoryError("Digital card not found.", "NOT_FOUND");
  }

  await recordAdminAuditLog(supabase, actor, {
    action: isPublished ? "card.published" : "card.unpublished",
    targetType: "digital_card",
    targetId: updated.id,
    targetLabel: `/card/${updated.slug}`,
    details: { isPublished, title: updated.title },
  });

  return {
    id: updated.id,
    slug: updated.slug,
    isPublished: updated.is_published,
  };
}

export async function setAdminCardActiveStatus(
  supabase: SupabaseClient<Database>,
  actor: Pick<AuthenticatedUser, "id" | "email" | "role">,
  cardId: string,
  isActive: boolean
): Promise<{ id: string; slug: string; isActive: boolean }> {
  if (!hasPermission(actor.role, "cards:manage_status")) {
    throw new RepositoryError(
      "Forbidden: insufficient permissions to activate or deactivate cards.",
      "FORBIDDEN"
    );
  }

  const { data: updated, error } = await supabase
    .from("digital_cards")
    .update({ is_active: isActive })
    .eq("id", cardId)
    .select("id, slug, title, is_active")
    .maybeSingle();

  if (error) {
    throw new RepositoryError(error.message, "CARD_ACTIVE_UPDATE_FAILED");
  }
  if (!updated) {
    throw new RepositoryError("Digital card not found.", "NOT_FOUND");
  }

  await recordAdminAuditLog(supabase, actor, {
    action: isActive ? "card.activated" : "card.deactivated",
    targetType: "digital_card",
    targetId: updated.id,
    targetLabel: `/card/${updated.slug}`,
    details: { isActive, title: updated.title },
  });

  return {
    id: updated.id,
    slug: updated.slug,
    isActive: updated.is_active,
  };
}
