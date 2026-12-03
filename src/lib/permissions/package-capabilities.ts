import {
  CARD_DESIGNS,
  type CardDesignId,
  type PackageTierId,
} from "@/constants";

/**
 * Centrally configurable package capabilities for TapToSaveMe.
 * Preserves the business rule:
 * - Core & Core Plus: No customer dashboard access
 * - Core Pro & Select: Customer dashboard access
 */
export interface PackageCapabilities {
  packageId: PackageTierId;
  allowCustomerDashboard: boolean;
  maxCards: number;
  allowedDesigns: readonly CardDesignId[];
  allowQrDownload: boolean;
  allowSocialLinks: boolean;
  allowCustomSlug: boolean;
}

const ALL_CARD_DESIGN_IDS: readonly CardDesignId[] = CARD_DESIGNS.map(
  (design) => design.id
);

export const PACKAGE_CAPABILITIES: Record<PackageTierId, PackageCapabilities> = {
  core: {
    packageId: "core",
    allowCustomerDashboard: false,
    maxCards: 1,
    allowedDesigns: ALL_CARD_DESIGN_IDS,
    allowQrDownload: true,
    allowSocialLinks: true,
    allowCustomSlug: true,
  },
  "core-plus": {
    packageId: "core-plus",
    allowCustomerDashboard: false,
    maxCards: 3,
    allowedDesigns: ALL_CARD_DESIGN_IDS,
    allowQrDownload: true,
    allowSocialLinks: true,
    allowCustomSlug: true,
  },
  "core-pro": {
    packageId: "core-pro",
    allowCustomerDashboard: true,
    maxCards: 5,
    allowedDesigns: ALL_CARD_DESIGN_IDS,
    allowQrDownload: true,
    allowSocialLinks: true,
    allowCustomSlug: true,
  },
  select: {
    packageId: "select",
    allowCustomerDashboard: true,
    maxCards: 10,
    allowedDesigns: ALL_CARD_DESIGN_IDS,
    allowQrDownload: true,
    allowSocialLinks: true,
    allowCustomSlug: true,
  },
};

export function getPackageCapabilities(
  packageId: PackageTierId,
  registry: Record<PackageTierId, PackageCapabilities> = PACKAGE_CAPABILITIES
): PackageCapabilities {
  return registry[packageId] ?? registry.core;
}

export function canAccessCustomerDashboard(
  packageId: PackageTierId,
  registry: Record<PackageTierId, PackageCapabilities> = PACKAGE_CAPABILITIES
): boolean {
  return getPackageCapabilities(packageId, registry).allowCustomerDashboard;
}

export function canUseCardDesign(
  packageId: PackageTierId,
  designId: CardDesignId,
  registry: Record<PackageTierId, PackageCapabilities> = PACKAGE_CAPABILITIES
): boolean {
  const capabilities = getPackageCapabilities(packageId, registry);
  return capabilities.allowedDesigns.includes(designId);
}

export function canCreateAdditionalCard(
  packageId: PackageTierId,
  existingCardCount: number,
  registry: Record<PackageTierId, PackageCapabilities> = PACKAGE_CAPABILITIES
): boolean {
  const capabilities = getPackageCapabilities(packageId, registry);
  return existingCardCount < capabilities.maxCards;
}

export interface PackagePermissionContext {
  packageId: PackageTierId;
  capabilities: PackageCapabilities;
}

export function enforcePackageDashboardInvariant(packageId: PackageTierId): boolean {
  return packageId === "core-pro" || packageId === "select";
}

export function mapPackageConfigRow(row: {
  package_id: PackageTierId;
  max_cards: number;
  allowed_designs: string[];
  allow_qr_download: boolean;
  allow_social_links: boolean;
  allow_custom_slug: boolean;
}): PackageCapabilities {
  const validDesigns = row.allowed_designs.filter((slug): slug is CardDesignId =>
    ALL_CARD_DESIGN_IDS.includes(slug as CardDesignId)
  );

  return {
    packageId: row.package_id,
    allowCustomerDashboard: enforcePackageDashboardInvariant(row.package_id),
    maxCards: Math.max(1, Math.min(100, row.max_cards)),
    allowedDesigns: validDesigns.length > 0 ? validDesigns : ALL_CARD_DESIGN_IDS,
    allowQrDownload: row.allow_qr_download,
    allowSocialLinks: row.allow_social_links,
    allowCustomSlug: row.allow_custom_slug,
  };
}

export function mergePackageCapabilitiesRegistry(
  rows: Array<{
    package_id: PackageTierId;
    max_cards: number;
    allowed_designs: string[];
    allow_qr_download: boolean;
    allow_social_links: boolean;
    allow_custom_slug: boolean;
  }>
): Record<PackageTierId, PackageCapabilities> {
  const merged: Record<PackageTierId, PackageCapabilities> = {
    core: { ...PACKAGE_CAPABILITIES.core },
    "core-plus": { ...PACKAGE_CAPABILITIES["core-plus"] },
    "core-pro": { ...PACKAGE_CAPABILITIES["core-pro"] },
    select: { ...PACKAGE_CAPABILITIES.select },
  };

  for (const row of rows) {
    if (row.package_id in merged) {
      merged[row.package_id] = mapPackageConfigRow(row);
    }
  }

  return merged;
}

export function createPendingPackageContext(
  packageId: PackageTierId
): PackagePermissionContext {
  return {
    packageId,
    capabilities: getPackageCapabilities(packageId),
  };
}
