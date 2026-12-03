"use server";

import { ROUTES } from "@/constants";
import { getAuthenticatedUser, resolveAuthorizedRedirect } from "@/lib/auth";

/**
 * Resolves the post-login redirect destination on the server using the
 * verified Supabase Auth session and server-controlled role metadata.
 */
export async function resolvePostLoginRedirectAction(
  requestedRedirect?: string | null
): Promise<string> {
  const user = await getAuthenticatedUser();
  if (!user) {
    return ROUTES.LOGIN;
  }

  return resolveAuthorizedRedirect(user.role, requestedRedirect);
}
