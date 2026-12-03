import type { CardDesignId, PackageTierId } from "@/constants";

export type SocialPlatform = "instagram" | "facebook" | "linkedin" | "youtube";

export type SocialLinksMap = Record<SocialPlatform, string>;

export interface CustomerProfileData {
  id: string;
  userId: string;
  packageTier: PackageTierId;
  fullName: string;
  designation: string;
  companyName: string;
  avatarUrl: string | null;
  avatarPath: string | null;
  phone: string;
  whatsapp: string;
  email: string;
  website: string;
  address: string;
  bio: string;
  updatedAt: string;
}

export interface CardDesignOption {
  id: string;
  slug: CardDesignId;
  name: string;
  description: string;
  sortOrder: number;
}

export interface DigitalCardRecord {
  id: string;
  userId: string;
  profileId: string;
  designId: string;
  designSlug: CardDesignId;
  slug: string;
  title: string;
  isPublished: boolean;
  isActive: boolean;
  socialLinks: SocialLinksMap;
  createdAt: string;
  updatedAt: string;
}

export interface PublicDigitalCard {
  id: string;
  slug: string;
  title: string;
  designSlug: CardDesignId;
  publicUrl: string;
  profile: {
    fullName: string;
    designation: string;
    companyName: string;
    avatarUrl: string | null;
    phone: string;
    whatsapp: string;
    email: string;
    website: string;
    address: string;
    bio: string;
  };
  socialLinks: SocialLinksMap;
}

export interface CustomerCardWorkspace {
  profile: CustomerProfileData | null;
  cards: DigitalCardRecord[];
  designs: CardDesignOption[];
}

export interface AdminDigitalCardRecord {
  id: string;
  slug: string;
  title: string;
  designSlug: CardDesignId;
  designName: string;
  ownerName: string | null;
  ownerPackageTier: PackageTierId | null;
  isPublished: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface ActionResult<T = void> {
  success: boolean;
  message?: string;
  fieldErrors?: Record<string, string[]>;
  data?: T;
}
