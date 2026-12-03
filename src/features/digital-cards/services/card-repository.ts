import type { SupabaseClient } from "@supabase/supabase-js";
import { CARD_DESIGNS, type CardDesignId, type PackageTierId } from "@/constants";
import {
  canAccessCustomerDashboard,
  canCreateAdditionalCard,
  canUseCardDesign,
  mergePackageCapabilitiesRegistry,
  PACKAGE_CAPABILITIES,
  type PackageCapabilities,
} from "@/lib/permissions";
import { buildPublicCardUrl } from "@/lib/utils";
import type { Database } from "@/types";
import type {
  DigitalCardInput,
  ProfileFormInput,
  SocialLinksInput,
} from "../schemas";
import type {
  CardDesignOption,
  CustomerCardWorkspace,
  CustomerProfileData,
  DigitalCardRecord,
  PublicDigitalCard,
  SocialLinksMap,
  SocialPlatform,
} from "../types";

export const PROFILE_PHOTOS_BUCKET = "profile-photos";

const EMPTY_SOCIAL_LINKS: SocialLinksMap = {
  instagram: "",
  facebook: "",
  linkedin: "",
  youtube: "",
};

const VALID_DESIGN_IDS = new Set<CardDesignId>(CARD_DESIGNS.map((d) => d.id));

function toCardDesignId(slug: string): CardDesignId {
  return VALID_DESIGN_IDS.has(slug as CardDesignId)
    ? (slug as CardDesignId)
    : "signature-violet";
}

function mapProfileRow(
  row: Database["public"]["Tables"]["customer_profiles"]["Row"]
): CustomerProfileData {
  return {
    id: row.id,
    userId: row.user_id,
    packageTier: row.package_tier,
    fullName: row.full_name,
    designation: row.designation,
    companyName: row.company_name,
    avatarUrl: row.avatar_url,
    avatarPath: row.avatar_path,
    phone: row.phone,
    whatsapp: row.whatsapp,
    email: row.email,
    website: row.website,
    address: row.address,
    bio: row.bio,
    updatedAt: row.updated_at,
  };
}

function mapSocialRows(
  rows: Array<Database["public"]["Tables"]["card_social_links"]["Row"]>
): SocialLinksMap {
  const map: SocialLinksMap = { ...EMPTY_SOCIAL_LINKS };
  for (const row of rows) {
    map[row.platform] = row.url;
  }
  return map;
}

export class RepositoryError extends Error {
  readonly code: string;

  constructor(message: string, code = "REPOSITORY_ERROR") {
    super(message);
    this.name = "RepositoryError";
    this.code = code;
  }
}

export async function getCustomerWorkspace(
  supabase: SupabaseClient<Database>,
  userId: string
): Promise<CustomerCardWorkspace> {
  const [{ data: profileRow, error: profileError }, { data: designRows, error: designError }, { data: cardRows, error: cardsError }] =
    await Promise.all([
      supabase
        .from("customer_profiles")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("card_designs")
        .select("*")
        .eq("is_active", true)
        .order("sort_order", { ascending: true }),
      supabase
        .from("digital_cards")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: true }),
    ]);

  if (profileError) {
    throw new RepositoryError(profileError.message, "PROFILE_FETCH_FAILED");
  }
  if (designError) {
    throw new RepositoryError(designError.message, "DESIGNS_FETCH_FAILED");
  }
  if (cardsError) {
    throw new RepositoryError(cardsError.message, "CARDS_FETCH_FAILED");
  }

  const designs: CardDesignOption[] = (designRows ?? []).map((d) => ({
    id: d.id,
    slug: toCardDesignId(d.slug),
    name: d.name,
    description: d.description,
    sortOrder: d.sort_order,
  }));

  const designSlugById = new Map<string, CardDesignId>(
    designs.map((d) => [d.id, d.slug])
  );

  const cardIds = (cardRows ?? []).map((c) => c.id);
  let socialRows: Array<
    Database["public"]["Tables"]["card_social_links"]["Row"]
  > = [];

  if (cardIds.length > 0) {
    const { data, error } = await supabase
      .from("card_social_links")
      .select("*")
      .eq("user_id", userId)
      .in("card_id", cardIds);

    if (error) {
      throw new RepositoryError(error.message, "SOCIAL_LINKS_FETCH_FAILED");
    }
    socialRows = data ?? [];
  }

  const socialsByCardId = new Map<
    string,
    Array<Database["public"]["Tables"]["card_social_links"]["Row"]>
  >();
  for (const link of socialRows) {
    const list = socialsByCardId.get(link.card_id) ?? [];
    list.push(link);
    socialsByCardId.set(link.card_id, list);
  }

  const cards: DigitalCardRecord[] = (cardRows ?? []).map((card) => ({
    id: card.id,
    userId: card.user_id,
    profileId: card.profile_id,
    designId: card.design_id,
    designSlug: designSlugById.get(card.design_id) ?? "signature-violet",
    slug: card.slug,
    title: card.title,
    isPublished: card.is_published,
    isActive: card.is_active,
    socialLinks: mapSocialRows(socialsByCardId.get(card.id) ?? []),
    createdAt: card.created_at,
    updatedAt: card.updated_at,
  }));

  return {
    profile: profileRow ? mapProfileRow(profileRow) : null,
    cards,
    designs,
  };
}

export async function upsertCustomerProfile(
  supabase: SupabaseClient<Database>,
  userId: string,
  input: ProfileFormInput
): Promise<CustomerProfileData> {
  const { data, error } = await supabase
    .from("customer_profiles")
    .upsert(
      {
        user_id: userId,
        full_name: input.fullName,
        designation: input.designation,
        company_name: input.companyName,
        phone: input.phone,
        whatsapp: input.whatsapp,
        email: input.email,
        website: input.website,
        address: input.address,
        bio: input.bio,
      },
      { onConflict: "user_id" }
    )
    .select("*")
    .single();

  if (error || !data) {
    throw new RepositoryError(
      error?.message ?? "Unable to save customer profile.",
      "PROFILE_SAVE_FAILED"
    );
  }

  return mapProfileRow(data);
}

async function resolveDesignBySlug(
  supabase: SupabaseClient<Database>,
  designSlug: CardDesignId
): Promise<Database["public"]["Tables"]["card_designs"]["Row"]> {
  const { data, error } = await supabase
    .from("card_designs")
    .select("*")
    .eq("slug", designSlug)
    .eq("is_active", true)
    .maybeSingle();

  if (error || !data) {
    throw new RepositoryError(
      `Card design "${designSlug}" is not available.`,
      "DESIGN_NOT_FOUND"
    );
  }

  return data;
}

async function syncSocialLinks(
  supabase: SupabaseClient<Database>,
  userId: string,
  cardId: string,
  socialLinks: SocialLinksInput
): Promise<SocialLinksMap> {
  const entries = Object.entries(socialLinks) as Array<[SocialPlatform, string]>;
  const toUpsert = entries
    .filter(([, url]) => url.trim().length > 0)
    .map(([platform, url]) => ({
      card_id: cardId,
      user_id: userId,
      platform,
      url: url.trim(),
    }));

  const platformsToDelete = entries
    .filter(([, url]) => url.trim().length === 0)
    .map(([platform]) => platform);

  if (platformsToDelete.length > 0) {
    const { error: deleteError } = await supabase
      .from("card_social_links")
      .delete()
      .eq("card_id", cardId)
      .eq("user_id", userId)
      .in("platform", platformsToDelete);

    if (deleteError) {
      throw new RepositoryError(
        deleteError.message,
        "SOCIAL_LINKS_DELETE_FAILED"
      );
    }
  }

  if (toUpsert.length > 0) {
    const { error: upsertError } = await supabase
      .from("card_social_links")
      .upsert(toUpsert, { onConflict: "card_id,platform" });

    if (upsertError) {
      throw new RepositoryError(
        upsertError.message,
        "SOCIAL_LINKS_SAVE_FAILED"
      );
    }
  }

  return {
    instagram: socialLinks.instagram.trim(),
    facebook: socialLinks.facebook.trim(),
    linkedin: socialLinks.linkedin.trim(),
    youtube: socialLinks.youtube.trim(),
  };
}

async function loadPackageRegistrySafe(
  supabase: SupabaseClient<Database>
): Promise<Record<PackageTierId, PackageCapabilities>> {
  try {
    const { data, error } = await supabase
      .from("package_configs")
      .select(
        "package_id, max_cards, allowed_designs, allow_qr_download, allow_social_links, allow_custom_slug"
      );

    if (error || !data || data.length === 0) {
      return PACKAGE_CAPABILITIES;
    }

    return mergePackageCapabilitiesRegistry(data);
  } catch {
    return PACKAGE_CAPABILITIES;
  }
}

export async function createDigitalCard(
  supabase: SupabaseClient<Database>,
  userId: string,
  input: DigitalCardInput
): Promise<DigitalCardRecord> {
  const [{ data: profile, error: profileError }, registry] = await Promise.all([
    supabase
      .from("customer_profiles")
      .select("*")
      .eq("user_id", userId)
      .maybeSingle(),
    loadPackageRegistrySafe(supabase),
  ]);

  if (profileError) {
    throw new RepositoryError(profileError.message, "PROFILE_FETCH_FAILED");
  }

  if (!profile) {
    throw new RepositoryError(
      "Please complete and save your customer profile before creating a card.",
      "PROFILE_REQUIRED"
    );
  }

  if (profile.is_active === false) {
    throw new RepositoryError(
      "Your customer account is currently suspended.",
      "ACCOUNT_SUSPENDED"
    );
  }

  const packageTier: PackageTierId = profile.package_tier;
  if (!canAccessCustomerDashboard(packageTier, registry)) {
    throw new RepositoryError(
      "Your current package does not include Customer Dashboard access.",
      "DASHBOARD_FORBIDDEN"
    );
  }
  if (!canUseCardDesign(packageTier, input.designSlug, registry)) {
    throw new RepositoryError(
      "Your current package does not permit the selected card design.",
      "DESIGN_FORBIDDEN"
    );
  }

  const { count, error: countError } = await supabase
    .from("digital_cards")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId);

  if (countError) {
    throw new RepositoryError(countError.message, "CARD_COUNT_FAILED");
  }

  if (!canCreateAdditionalCard(packageTier, count ?? 0, registry)) {
    throw new RepositoryError(
      "You have reached the maximum number of digital cards for your package.",
      "CARD_LIMIT_REACHED"
    );
  }

  const design = await resolveDesignBySlug(supabase, input.designSlug);

  const { data: created, error: insertError } = await supabase
    .from("digital_cards")
    .insert({
      user_id: userId,
      profile_id: profile.id,
      design_id: design.id,
      slug: input.slug,
      title: input.title,
      is_published: input.isPublished,
      is_active: true,
    })
    .select("*")
    .single();

  if (insertError) {
    if (insertError.code === "23505") {
      throw new RepositoryError(
        "This public card URL slug is already taken. Please choose another.",
        "SLUG_TAKEN"
      );
    }
    throw new RepositoryError(insertError.message, "CARD_CREATE_FAILED");
  }

  const socialLinks = await syncSocialLinks(
    supabase,
    userId,
    created.id,
    input.socialLinks
  );

  return {
    id: created.id,
    userId: created.user_id,
    profileId: created.profile_id,
    designId: created.design_id,
    designSlug: toCardDesignId(design.slug),
    slug: created.slug,
    title: created.title,
    isPublished: created.is_published,
    isActive: created.is_active,
    socialLinks,
    createdAt: created.created_at,
    updatedAt: created.updated_at,
  };
}

export async function updateDigitalCard(
  supabase: SupabaseClient<Database>,
  userId: string,
  cardId: string,
  input: DigitalCardInput
): Promise<DigitalCardRecord> {
  const [
    { data: existingCard, error: cardFetchError },
    { data: profile, error: profileError },
    registry,
  ] = await Promise.all([
    supabase
      .from("digital_cards")
      .select("*")
      .eq("id", cardId)
      .eq("user_id", userId)
      .maybeSingle(),
    supabase
      .from("customer_profiles")
      .select("id, package_tier, is_active")
      .eq("user_id", userId)
      .maybeSingle(),
    loadPackageRegistrySafe(supabase),
  ]);

  if (cardFetchError) {
    throw new RepositoryError(cardFetchError.message, "CARD_FETCH_FAILED");
  }
  if (!existingCard || existingCard.user_id !== userId) {
    throw new RepositoryError(
      "Digital card not found or access denied.",
      "FORBIDDEN"
    );
  }
  if (profileError || !profile) {
    throw new RepositoryError(
      "Customer profile not found.",
      "PROFILE_REQUIRED"
    );
  }

  if (profile.is_active === false) {
    throw new RepositoryError(
      "Your customer account is currently suspended.",
      "ACCOUNT_SUSPENDED"
    );
  }

  if (!canAccessCustomerDashboard(profile.package_tier, registry)) {
    throw new RepositoryError(
      "Your current package does not include Customer Dashboard access.",
      "DASHBOARD_FORBIDDEN"
    );
  }

  if (!canUseCardDesign(profile.package_tier, input.designSlug, registry)) {
    throw new RepositoryError(
      "Your current package does not permit the selected card design.",
      "DESIGN_FORBIDDEN"
    );
  }

  const design = await resolveDesignBySlug(supabase, input.designSlug);

  const { data: updated, error: updateError } = await supabase
    .from("digital_cards")
    .update({
      design_id: design.id,
      slug: input.slug,
      title: input.title,
      is_published: input.isPublished,
    })
    .eq("id", cardId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (updateError || !updated) {
    if (updateError?.code === "23505") {
      throw new RepositoryError(
        "This public card URL slug is already taken. Please choose another.",
        "SLUG_TAKEN"
      );
    }
    throw new RepositoryError(
      updateError?.message ?? "Unable to update digital card.",
      "CARD_UPDATE_FAILED"
    );
  }

  const socialLinks = await syncSocialLinks(
    supabase,
    userId,
    updated.id,
    input.socialLinks
  );

  return {
    id: updated.id,
    userId: updated.user_id,
    profileId: updated.profile_id,
    designId: updated.design_id,
    designSlug: toCardDesignId(design.slug),
    slug: updated.slug,
    title: updated.title,
    isPublished: updated.is_published,
    isActive: updated.is_active,
    socialLinks,
    createdAt: updated.created_at,
    updatedAt: updated.updated_at,
  };
}

export async function setCardPublishStatus(
  supabase: SupabaseClient<Database>,
  userId: string,
  cardId: string,
  isPublished: boolean
): Promise<DigitalCardRecord> {
  const [{ data: existingCard, error: fetchError }, { data: profile }] =
    await Promise.all([
      supabase
        .from("digital_cards")
        .select("*")
        .eq("id", cardId)
        .eq("user_id", userId)
        .maybeSingle(),
      supabase
        .from("customer_profiles")
        .select("package_tier")
        .eq("user_id", userId)
        .maybeSingle(),
    ]);

  if (fetchError) {
    throw new RepositoryError(fetchError.message, "CARD_FETCH_FAILED");
  }
  if (!existingCard || existingCard.user_id !== userId) {
    throw new RepositoryError(
      "Digital card not found or access denied.",
      "FORBIDDEN"
    );
  }
  if (!profile || !canAccessCustomerDashboard(profile.package_tier)) {
    throw new RepositoryError(
      "Your current package does not include Customer Dashboard access.",
      "DASHBOARD_FORBIDDEN"
    );
  }

  const { data: updated, error: updateError } = await supabase
    .from("digital_cards")
    .update({ is_published: isPublished })
    .eq("id", cardId)
    .eq("user_id", userId)
    .select("*")
    .single();

  if (updateError || !updated) {
    throw new RepositoryError(
      updateError?.message ?? "Unable to update publish state.",
      "CARD_PUBLISH_FAILED"
    );
  }

  const [{ data: design }, { data: socialRows }] = await Promise.all([
    supabase
      .from("card_designs")
      .select("slug")
      .eq("id", updated.design_id)
      .maybeSingle(),
    supabase
      .from("card_social_links")
      .select("*")
      .eq("card_id", updated.id)
      .eq("user_id", userId),
  ]);

  return {
    id: updated.id,
    userId: updated.user_id,
    profileId: updated.profile_id,
    designId: updated.design_id,
    designSlug: toCardDesignId(design?.slug ?? "signature-violet"),
    slug: updated.slug,
    title: updated.title,
    isPublished: updated.is_published,
    isActive: updated.is_active,
    socialLinks: mapSocialRows(socialRows ?? []),
    createdAt: updated.created_at,
    updatedAt: updated.updated_at,
  };
}

export async function uploadProfilePhoto(
  supabase: SupabaseClient<Database>,
  userId: string,
  file: {
    name: string;
    type: string;
    size: number;
    arrayBuffer: () => Promise<ArrayBuffer>;
  }
): Promise<{ avatarUrl: string; avatarPath: string }> {
  const { data: existingProfile, error: profileFetchError } = await supabase
    .from("customer_profiles")
    .select("id, package_tier, avatar_path")
    .eq("user_id", userId)
    .maybeSingle();

  if (profileFetchError) {
    throw new RepositoryError(
      profileFetchError.message,
      "PROFILE_FETCH_FAILED"
    );
  }

  if (
    existingProfile &&
    !canAccessCustomerDashboard(existingProfile.package_tier)
  ) {
    throw new RepositoryError(
      "Your current package does not include Customer Dashboard access.",
      "DASHBOARD_FORBIDDEN"
    );
  }

  const extension =
    file.type === "image/png"
      ? "png"
      : file.type === "image/webp"
        ? "webp"
        : "jpg";
  const objectPath = `${userId}/avatar-${Date.now()}.${extension}`;
  const buffer = await file.arrayBuffer();

  const { error: uploadError } = await supabase.storage
    .from(PROFILE_PHOTOS_BUCKET)
    .upload(objectPath, buffer, {
      contentType: file.type,
      upsert: true,
    });

  if (uploadError) {
    throw new RepositoryError(uploadError.message, "AVATAR_UPLOAD_FAILED");
  }

  const { data: publicUrlData } = supabase.storage
    .from(PROFILE_PHOTOS_BUCKET)
    .getPublicUrl(objectPath);

  const avatarUrl = publicUrlData.publicUrl;

  const { error: profileSaveError } = await supabase
    .from("customer_profiles")
    .upsert(
      {
        user_id: userId,
        avatar_url: avatarUrl,
        avatar_path: objectPath,
      },
      { onConflict: "user_id" }
    );

  if (profileSaveError) {
    await supabase.storage
      .from(PROFILE_PHOTOS_BUCKET)
      .remove([objectPath]);
    throw new RepositoryError(
      profileSaveError.message,
      "PROFILE_SAVE_FAILED"
    );
  }

  if (
    existingProfile?.avatar_path &&
    existingProfile.avatar_path !== objectPath &&
    existingProfile.avatar_path.startsWith(`${userId}/`)
  ) {
    await supabase.storage
      .from(PROFILE_PHOTOS_BUCKET)
      .remove([existingProfile.avatar_path]);
  }

  return { avatarUrl, avatarPath: objectPath };
}

export async function getPublicCardBySlug(
  supabase: SupabaseClient<Database>,
  slug: string
): Promise<PublicDigitalCard | null> {
  const { data: card, error: cardError } = await supabase
    .from("digital_cards")
    .select("*")
    .eq("slug", slug)
    .eq("is_published", true)
    .eq("is_active", true)
    .maybeSingle();

  if (cardError || !card || !card.is_published || !card.is_active) {
    return null;
  }

  const [{ data: profile }, { data: design }, { data: socialRows }] =
    await Promise.all([
      supabase
        .from("customer_profiles")
        .select("*")
        .eq("id", card.profile_id)
        .maybeSingle(),
      supabase
        .from("card_designs")
        .select("slug")
        .eq("id", card.design_id)
        .maybeSingle(),
      supabase
        .from("card_social_links")
        .select("*")
        .eq("card_id", card.id),
    ]);

  if (!profile) {
    return null;
  }

  return {
    id: card.id,
    slug: card.slug,
    title: card.title,
    designSlug: toCardDesignId(design?.slug ?? "signature-violet"),
    publicUrl: buildPublicCardUrl(card.slug),
    profile: {
      fullName: profile.full_name,
      designation: profile.designation,
      companyName: profile.company_name,
      avatarUrl: profile.avatar_url,
      phone: profile.phone,
      whatsapp: profile.whatsapp,
      email: profile.email,
      website: profile.website,
      address: profile.address,
      bio: profile.bio,
    },
    socialLinks: mapSocialRows(socialRows ?? []),
  };
}
