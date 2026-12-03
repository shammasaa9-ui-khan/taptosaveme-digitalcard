import { getAppUrl } from "@/config/env";
import { ROUTES } from "@/constants";

/**
 * Builds the canonical public URL for a customer's NFC / digital card profile.
 */
export function buildPublicCardUrl(slug: string): string {
  const baseUrl = getAppUrl().replace(/\/+$/, "");
  const cleanSlug = slug.replace(/^\/+|\/+$/g, "");
  return `${baseUrl}${ROUTES.PUBLIC_CARD_BASE}/${cleanSlug}`;
}
