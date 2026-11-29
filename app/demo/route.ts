import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { createSession } from "@/lib/auth";
import { DEMO_EMAIL } from "@/lib/demo";

export const dynamic = "force-dynamic";

/**
 * No login step: visitors without a session are sent here by proxy.ts, get a
 * session for the shared demo restaurant, and continue to where they were
 * going. Real accounts still sign in at /login.
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const nextParam = url.searchParams.get("next") ?? "/";
  // Only same-site paths, never "//evil.com" or absolute URLs.
  const next = nextParam.startsWith("/") && !nextParam.startsWith("//") ? nextParam : "/";

  const demo = await db.user.findUnique({ where: { email: DEMO_EMAIL }, select: { id: true } });
  if (!demo) return NextResponse.redirect(new URL("/login", url));

  await createSession(demo.id);
  return NextResponse.redirect(new URL(next, url));
}
