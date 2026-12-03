import { createBrowserClient } from "@supabase/ssr";
import { getPublicSupabaseEnv } from "@/config/env";
import type { Database } from "@/types";

/**
 * Creates a Supabase client for browser (Client Component) usage.
 * Uses only the public anon key; subject to Supabase Row Level Security.
 */
export function createSupabaseBrowserClient() {
  const { url, anonKey, isConfigured } = getPublicSupabaseEnv();

  if (!isConfigured) {
    throw new Error(
      "Supabase environment variables are not configured. Set NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY."
    );
  }

  return createBrowserClient<Database>(url, anonKey);
}
