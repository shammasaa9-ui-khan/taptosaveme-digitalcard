import { NextResponse, type NextRequest } from "next/server";
import { ROUTES } from "@/constants";
import { updateSession } from "@/lib/supabase/middleware";

const PROTECTED_PREFIXES = [
  ROUTES.DASHBOARD,
  ROUTES.ADMIN,
  ROUTES.SUPER_ADMIN,
] as const;

/**
 * Next.js 16 request proxy boundary.
 * Refreshes Supabase Auth cookies and performs an initial session check for
 * protected portals before server-side RBAC guards run inside layouts.
 */
export async function proxy(request: NextRequest) {
  const { response, user } = await updateSession(request);
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );

  if (isProtected && !user) {
    const loginUrl = new URL(ROUTES.LOGIN, request.url);
    loginUrl.searchParams.set("redirectTo", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
