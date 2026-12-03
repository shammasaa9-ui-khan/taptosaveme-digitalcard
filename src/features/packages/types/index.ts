import type { CardDesignId, PackageTierId } from "@/constants";

export interface ManagedPackageConfig {
  packageId: PackageTierId;
  name: string;
  tagline: string;
  allowCustomerDashboard: boolean;
  maxCards: number;
  allowedDesigns: CardDesignId[];
  allowQrDownload: boolean;
  allowSocialLinks: boolean;
  allowCustomSlug: boolean;
  customerCount: number;
  updatedAt: string | null;
}

export interface PackageActionResult<T = undefined> {
  success: boolean;
  message: string;
  data?: T;
}
