import { PACKAGE_TIERS, USER_ROLES, type PackageTierId } from "@/constants";
import { isValidStaffRole, isValidUserRole } from "@/lib/permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthenticatedUser, UserRole } from "@/types";

const VALID_PACKAGE_TIERS = new Set<PackageTierId>(
  PACKAGE_TIERS.map((pkg) => pkg.id)
);

function toPackageTier(value: unknown): PackageTierId | undefined {
  return typeof value === "string" && VALID_PACKAGE_TIERS.has(value as PackageTierId)
    ? (value as PackageTierId)
    : undefined;
}

/**
 * Resolves the current authenticated user from Supabase Auth on the server.
 * Staff roles are resolved from `staff_members` first and fallback to server-controlled
 * `app_metadata`; customer package tier and suspension status are read from `customer_profiles`.
 */
export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return null;
  }

  const {
    data: { user },
    error,
  } = await supabase.auth.getUser();

  if (error || !user) {
    return null;
  }

  const metadataFullName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name
      : undefined;

  // 1. Check authoritative staff_members table first
  const { data: staffRow, error: staffError } = await supabase
    .from("staff_members")
    .select("role, is_active, full_name")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!staffError && staffRow && isValidStaffRole(staffRow.role)) {
    return {
      id: user.id,
      email: user.email ?? "",
      role: staffRow.role,
      isActive: staffRow.is_active,
      fullName: staffRow.full_name || metadataFullName,
    };
  }

  // 2. Fall back to server-controlled app_metadata role
  const rawRole = user.app_metadata?.role;
  const role: UserRole = isValidUserRole(rawRole)
    ? rawRole
    : USER_ROLES.CUSTOMER;

  if (role !== USER_ROLES.CUSTOMER) {
    return {
      id: user.id,
      email: user.email ?? "",
      role,
      isActive: true,
      fullName: metadataFullName,
    };
  }

  // 3. Customer role: load package tier & active/suspended status
  let packageTier: PackageTierId =
    toPackageTier(user.app_metadata?.package_tier) ?? "core";
  let isActive = true;
  let profileFullName: string | undefined;

  const { data: profileRow, error: profileError } = await supabase
    .from("customer_profiles")
    .select("package_tier, is_active, full_name")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!profileError && profileRow) {
    const dbTier = toPackageTier(profileRow.package_tier);
    if (dbTier) {
      packageTier = dbTier;
    }
    if (typeof profileRow.is_active === "boolean") {
      isActive = profileRow.is_active;
    }
    if (profileRow.full_name) {
      profileFullName = profileRow.full_name;
    }
  } else if (profileError) {
    // Graceful fallback if Phase 3 columns are not yet applied in DB
    const { data: legacyProfile } = await supabase
      .from("customer_profiles")
      .select("package_tier")
      .eq("user_id", user.id)
      .maybeSingle();

    const dbTier = toPackageTier(legacyProfile?.package_tier);
    if (dbTier) {
      packageTier = dbTier;
    }
  }

  return {
    id: user.id,
    email: user.email ?? "",
    role,
    isActive,
    packageTier,
    fullName: profileFullName ?? metadataFullName,
  };
}
