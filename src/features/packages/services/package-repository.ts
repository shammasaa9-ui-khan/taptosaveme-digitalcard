import type { SupabaseClient } from "@supabase/supabase-js";
import {
  CARD_DESIGNS,
  PACKAGE_TIERS,
  type CardDesignId,
  type PackageTierId,
} from "@/constants";
import { recordAdminAuditLog } from "@/features/staff";
import {
  enforcePackageDashboardInvariant,
  hasPermission,
  mergePackageCapabilitiesRegistry,
  PACKAGE_CAPABILITIES,
  type PackageCapabilities,
} from "@/lib/permissions";
import type { AuthenticatedUser, Database, UserRole } from "@/types";
import type { UpdatePackageConfigInput } from "../schemas";
import type { ManagedPackageConfig } from "../types";

export class PackageRepositoryError extends Error {
  readonly code: string;

  constructor(message: string, code = "PACKAGE_REPOSITORY_ERROR") {
    super(message);
    this.name = "PackageRepositoryError";
    this.code = code;
  }
}

export async function getCentralPackageRegistry(
  supabase: SupabaseClient<Database> | null
): Promise<Record<PackageTierId, PackageCapabilities>> {
  if (!supabase) {
    return PACKAGE_CAPABILITIES;
  }

  const { data, error } = await supabase
    .from("package_configs")
    .select(
      "package_id, max_cards, allowed_designs, allow_qr_download, allow_social_links, allow_custom_slug"
    );

  if (error || !data || data.length === 0) {
    return PACKAGE_CAPABILITIES;
  }

  return mergePackageCapabilitiesRegistry(data);
}

export async function listManagedPackages(
  supabase: SupabaseClient<Database>,
  actorRole: UserRole
): Promise<ManagedPackageConfig[]> {
  if (!hasPermission(actorRole, "packages:view")) {
    throw new PackageRepositoryError(
      "Forbidden: insufficient permissions to view package configurations.",
      "FORBIDDEN"
    );
  }

  const [{ data: configRows, error: configError }, { data: profiles, error: profileError }] =
    await Promise.all([
      supabase.from("package_configs").select("*"),
      supabase.from("customer_profiles").select("package_tier"),
    ]);

  if (configError) {
    throw new PackageRepositoryError(configError.message, "PACKAGES_FETCH_FAILED");
  }
  if (profileError) {
    throw new PackageRepositoryError(profileError.message, "PROFILES_FETCH_FAILED");
  }

  const registry = mergePackageCapabilitiesRegistry(configRows ?? []);
  const updatedByPkg = new Map<PackageTierId, string>(
    (configRows ?? []).map((row) => [row.package_id, row.updated_at])
  );
  const countByPkg = new Map<PackageTierId, number>();

  for (const row of profiles ?? []) {
    countByPkg.set(
      row.package_tier,
      (countByPkg.get(row.package_tier) ?? 0) + 1
    );
  }

  return PACKAGE_TIERS.map((tier) => {
    const cap = registry[tier.id];
    return {
      packageId: tier.id,
      name: tier.name,
      tagline: tier.tagline,
      allowCustomerDashboard: enforcePackageDashboardInvariant(tier.id),
      maxCards: cap.maxCards,
      allowedDesigns: [...cap.allowedDesigns],
      allowQrDownload: cap.allowQrDownload,
      allowSocialLinks: cap.allowSocialLinks,
      allowCustomSlug: cap.allowCustomSlug,
      customerCount: countByPkg.get(tier.id) ?? 0,
      updatedAt: updatedByPkg.get(tier.id) ?? null,
    };
  });
}

export async function updatePackageConfiguration(
  supabase: SupabaseClient<Database>,
  actor: Pick<AuthenticatedUser, "id" | "email" | "role">,
  input: UpdatePackageConfigInput
): Promise<ManagedPackageConfig> {
  if (!hasPermission(actor.role, "packages:manage")) {
    throw new PackageRepositoryError(
      "Forbidden: only Super Admin can update package configurations.",
      "FORBIDDEN"
    );
  }

  const tierMeta = PACKAGE_TIERS.find((t) => t.id === input.packageId);
  if (!tierMeta) {
    throw new PackageRepositoryError("Unknown package tier.", "INVALID_PACKAGE");
  }

  // Enforce Phase 1/2/3 invariant: Core & Core Plus never unlock customer dashboard; Core Pro & Select always do.
  const allowCustomerDashboard = enforcePackageDashboardInvariant(input.packageId);
  const validDesignSet = new Set<string>(CARD_DESIGNS.map((d) => d.id));
  const sanitizedDesigns = input.allowedDesigns.filter((d) =>
    validDesignSet.has(d)
  ) as CardDesignId[];

  if (sanitizedDesigns.length === 0) {
    throw new PackageRepositoryError(
      "At least one valid card design template is required.",
      "INVALID_DESIGNS"
    );
  }

  const { data: updated, error } = await supabase
    .from("package_configs")
    .update({
      allow_customer_dashboard: allowCustomerDashboard,
      max_cards: input.maxCards,
      allowed_designs: sanitizedDesigns,
      allow_qr_download: input.allowQrDownload,
      allow_social_links: input.allowSocialLinks,
      allow_custom_slug: input.allowCustomSlug,
    })
    .eq("package_id", input.packageId)
    .select("*")
    .maybeSingle();

  if (error) {
    throw new PackageRepositoryError(error.message, "PACKAGE_UPDATE_FAILED");
  }
  if (!updated) {
    throw new PackageRepositoryError(
      "Package configuration record not found.",
      "NOT_FOUND"
    );
  }

  await recordAdminAuditLog(supabase, actor, {
    action: "package.updated",
    targetType: "package",
    targetId: updated.package_id,
    targetLabel: tierMeta.name,
    details: {
      allowCustomerDashboard,
      maxCards: updated.max_cards,
      allowedDesigns: updated.allowed_designs,
      allowQrDownload: updated.allow_qr_download,
      allowSocialLinks: updated.allow_social_links,
      allowCustomSlug: updated.allow_custom_slug,
    },
  });

  return {
    packageId: updated.package_id,
    name: tierMeta.name,
    tagline: tierMeta.tagline,
    allowCustomerDashboard,
    maxCards: updated.max_cards,
    allowedDesigns: sanitizedDesigns,
    allowQrDownload: updated.allow_qr_download,
    allowSocialLinks: updated.allow_social_links,
    allowCustomSlug: updated.allow_custom_slug,
    customerCount: 0,
    updatedAt: updated.updated_at,
  };
}
