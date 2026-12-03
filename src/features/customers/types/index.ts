import type { PackageTierId } from "@/constants";

export interface CustomerAccountContract {
  id: string;
  userId: string;
  createdAt: string;
}

export interface CustomerCardSummary {
  id: string;
  slug: string;
  title: string;
  isPublished: boolean;
  isActive: boolean;
  createdAt: string;
}

export interface AdminCustomerRecord {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone: string;
  whatsapp: string;
  companyName: string;
  designation: string;
  website: string;
  bio: string;
  packageTier: PackageTierId;
  allowCustomerDashboard: boolean;
  isActive: boolean;
  suspendedAt: string | null;
  createdAt: string;
  updatedAt: string;
  cards: CustomerCardSummary[];
}

export interface CustomerFilterInput {
  query?: string;
  packageTier?: PackageTierId | "all";
  status?: "all" | "active" | "suspended";
}

export interface CustomerActionResult<T = undefined> {
  success: boolean;
  message: string;
  data?: T;
}
