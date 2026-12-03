import { redirect } from "next/navigation";
import { ROLE_DEFAULT_REDIRECT, ROUTES } from "@/constants";
import {
  hasPermission,
  hasRequiredRole,
  isAdminRole,
} from "@/lib/permissions";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { AuthenticatedUser, Permission, UserRole } from "@/types";
import { getAuthenticatedUser } from "./session";

/**
 * Server-side authentication guard. Redirects to /login if no verified
 * Supabase user session exists.
 */
export async function requireAuthenticatedUser(): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser();

  if (!user) {
    redirect(ROUTES.LOGIN);
  }

  return user;
}

/**
 * Server-side role-based access control guard.
 * Ensures unauthenticated users are sent to /login and authenticated users
 * without a permitted role are redirected to their own portal root.
 */
export async function requireRole(
  allowedRoles: readonly UserRole[]
): Promise<AuthenticatedUser> {
  const user = await requireAuthenticatedUser();

  if (!hasRequiredRole(user.role, allowedRoles)) {
    redirect(ROLE_DEFAULT_REDIRECT[user.role]);
  }

  return user;
}

/**
 * Server-side permission guard for fine-grained RBAC across Admin/Super Admin routes.
 */
export async function requirePermission(
  permission: Permission,
  fallbackRoute?: string
): Promise<AuthenticatedUser> {
  const user = await requireAuthenticatedUser();

  if (!user.isActive) {
    redirect(ROLE_DEFAULT_REDIRECT[user.role]);
  }

  if (!hasPermission(user.role, permission)) {
    redirect(fallbackRoute ?? ROLE_DEFAULT_REDIRECT[user.role]);
  }

  return user;
}

/**
 * Server Action authorization helper.
 * Never redirects; returns structured unauthorized error when session, active status,
 * staff role, or required permission is missing.
 */
export async function requireStaffActionContext(requiredPermission: Permission) {
  const user = await getAuthenticatedUser();
  if (!user) {
    return { error: "Authentication required.", user: null, supabase: null };
  }

  if (!user.isActive) {
    return {
      error: "Your staff account is inactive. Contact a Super Admin.",
      user: null,
      supabase: null,
    };
  }

  if (!isAdminRole(user.role) || !hasPermission(user.role, requiredPermission)) {
    return {
      error: "Forbidden: insufficient role permissions for this operation.",
      user: null,
      supabase: null,
    };
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return {
      error: "Supabase environment variables are not configured.",
      user: null,
      supabase: null,
    };
  }

  return { error: null, user, supabase };
}
