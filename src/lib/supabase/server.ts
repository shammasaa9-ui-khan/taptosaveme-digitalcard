import { cookies } from "next/headers";
import { connection } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { getPublicSupabaseEnv, getServiceRoleKey } from "@/config/env";
import type { Database } from "@/types";

/**
 * Creates a request-scoped Supabase client for Server Components, Server Actions,
 * and Route Handlers using the anon key and Next.js request cookies.
 */
export async function createSupabaseServerClient() {
  const { url, anonKey, isConfigured } = getPublicSupabaseEnv();

  if (!isConfigured) {
    return null;
  }

  await connection();
  const cookieStore = await cookies();

  return createServerClient<Database>(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component where mutating cookies is disallowed.
          // Session cookie refreshes are persisted by src/proxy.ts via updateSession.
        }
      },
    },
  });
}

/**
 * Creates a privileged Supabase client using the service-role key.
 * Strictly server-only; never expose or import into client bundles.
 */
export function createSupabaseAdminClient() {
  if (typeof window !== "undefined") {
    throw new Error("createSupabaseAdminClient must only run on the server.");
  }

  const { url, isConfigured } = getPublicSupabaseEnv();
  if (!isConfigured) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL is not configured.");
  }

  const serviceRoleKey = getServiceRoleKey();

  return createClient<Database>(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
