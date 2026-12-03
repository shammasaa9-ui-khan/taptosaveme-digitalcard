import { ROLE_DEFAULT_REDIRECT, ROUTES, USER_ROLES } from "@/constants";
import { isAdminRole } from "@/lib/permissions";
import type { UserRole } from "@/types";

const AUTH_ROUTES = new Set<string>([
  ROUTES.LOGIN,
  ROUTES.REGISTER,
  ROUTES.FORGOT_PASSWORD,
]);

/**
 * Validates a relative redirect path to prevent open-redirect vulnerabilities.
 * Rejects protocol-relative URLs, backslashes, external schemes, and auth pages.
 */
export function getSafeRedirectPath(
  rawRedirect: string | null | undefined,
  fallback: string = ROUTES.DASHBOARD
): string {
  if (!rawRedirect) {
    return fallback;
  }

  const trimmed = rawRedirect.trim();
  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("\\") ||
    /[\r\n\t\0]/.test(trimmed)
  ) {
    return fallback;
  }

  try {
    const parsed = new URL(trimmed, "https://app.local");
    if (parsed.origin !== "https://app.local") {
      return fallback;
    }

    const normalized = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    if (AUTH_ROUTES.has(parsed.pathname)) {
      return fallback;
    }

    return normalized;
  } catch {
    return fallback;
  }
}

function isRouteAllowedForRole(pathname: string, role: UserRole): boolean {
  if (
    pathname === ROUTES.SUPER_ADMIN ||
    pathname.startsWith(`${ROUTES.SUPER_ADMIN}/`)
  ) {
    return role === USER_ROLES.SUPER_ADMIN;
  }

  if (pathname === ROUTES.ADMIN || pathname.startsWith(`${ROUTES.ADMIN}/`)) {
    return isAdminRole(role);
  }

  if (
    pathname === ROUTES.DASHBOARD ||
    pathname.startsWith(`${ROUTES.DASHBOARD}/`)
  ) {
    return role === USER_ROLES.CUSTOMER;
  }

  return true;
}

/**
 * Resolves a safe post-login redirect target authorized for the user's role.
 * Falls back to the role's default portal when redirectTo is missing, unsafe,
 * or belongs to a portal the user cannot access.
 */
export function resolveAuthorizedRedirect(
  role: UserRole,
  rawRedirect: string | null | undefined
): string {
  const defaultRoute = ROLE_DEFAULT_REDIRECT[role];
  const safePath = getSafeRedirectPath(rawRedirect, defaultRoute);

  try {
    const parsed = new URL(safePath, "https://app.local");
    if (!isRouteAllowedForRole(parsed.pathname, role)) {
      return defaultRoute;
    }
    return safePath;
  } catch {
    return defaultRoute;
  }
}
