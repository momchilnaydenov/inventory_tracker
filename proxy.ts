import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

// Must match SESSION_COOKIE in lib/auth.ts.
const SESSION_COOKIE_NAME = "inv_session";

// Only checks that the cookie exists: this is a fast first gate.
// The JWT itself is verified in app/(app)/layout.tsx.
export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isPublic =
    pathname === "/login" ||
    pathname.startsWith("/login/") ||
    pathname === "/register" ||
    pathname.startsWith("/register/") ||
    pathname.startsWith("/invite/") ||
    pathname === "/demo" ||
    // Vercel Cron: authenticated with CRON_SECRET inside the route.
    pathname.startsWith("/api/cron/");

  if (!isPublic && !request.cookies.has(SESSION_COOKIE_NAME)) {
    // No login step: enter the demo restaurant, then continue to this page.
    // API calls still get a redirect they cannot follow into the demo.
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Не сте влезли" }, { status: 401 });
    }
    const demo = new URL("/demo", request.url);
    demo.searchParams.set("next", pathname + request.nextUrl.search);
    return NextResponse.redirect(demo);
  }
  // Layouts cannot read the URL; pass it on so app/(app)/layout.tsx can check
  // whether the person's role may open this page.
  const headers = new Headers(request.headers);
  headers.set("x-pathname", pathname);
  return NextResponse.next({ request: { headers } });
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|manifest.json|icons/|.*\\..*).*)",
  ],
};
