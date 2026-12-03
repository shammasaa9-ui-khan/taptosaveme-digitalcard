import { NextResponse, type NextRequest } from "next/server";
import { ROUTES } from "@/constants";
import { getSafeRedirectPath } from "@/lib/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Supabase Auth PKCE / email confirmation / password recovery callback handler.
 */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const safeNext = getSafeRedirectPath(
    searchParams.get("next"),
    ROUTES.DASHBOARD
  );

  if (code) {
    const supabase = await createSupabaseServerClient();
    if (supabase) {
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        return NextResponse.redirect(`${origin}${safeNext}`);
      }
    }
  }

  return NextResponse.redirect(`${origin}${ROUTES.LOGIN}?error=callback_failed`);
}
