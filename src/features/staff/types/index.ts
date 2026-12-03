import type { PackageTierId } from "@/constants";
import type { Json, StaffRole } from "@/types";

export interface StaffMemberContract {
  id: string;
  userId: string;
  email: string;
  fullName: string;
  role: StaffRole;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface AuditLogRecord {
  id: string;
  actorUserId: string;
  actorEmail: string;
  actorRole: string;
  action: string;
  targetType: string;
  targetId: string;
  targetLabel: string;
  details: Json;
  createdAt: string;
}

export interface CustomerActivityItem {
  id: string;
  type: "customer_registered" | "profile_updated" | "card_created" | "card_published";
  title: string;
  subtitle: string;
  timestamp: string;
}

export interface PackageCustomerStat {
  packageId: PackageTierId;
  name: string;
  count: number;
  allowCustomerDashboard: boolean;
}

export interface SuperAdminDashboardStats {
  totalCustomers: number;
  activeCustomers: number;
  suspendedCustomers: number;
  totalCards: number;
  publishedCards: number;
  unpublishedCards: number;
  inactiveCards: number;
  totalStaff: number;
  activeStaff: number;
  packageBreakdown: PackageCustomerStat[];
  recentCustomerActivities: CustomerActivityItem[];
  recentAuditLogs: AuditLogRecord[];
}

export interface AdminDashboardStats {
  totalCustomers: number | null;
  activeCustomers: number | null;
  totalCards: number;
  publishedCards: number;
  unpublishedCards: number;
  recentActivities: CustomerActivityItem[];
}

export interface StaffActionResult<T = undefined> {
  success: boolean;
  message: string;
  data?: T;
}
