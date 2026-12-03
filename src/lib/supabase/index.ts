/**
 * Browser-safe Supabase barrel export.
 * Import server and middleware helpers directly from "@/lib/supabase/server"
 * and "@/lib/supabase/middleware" so server-only code never enters client bundles.
 */
export { createSupabaseBrowserClient } from "./client";
