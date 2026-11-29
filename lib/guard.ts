import "server-only";
import { redirect } from "next/navigation";
import { getSession, type Session } from "@/lib/auth";
import { canUseArea, homeFor, type Area } from "@/lib/permissions";

/**
 * For pages and area layouts: redirects to /login when logged out and to the
 * role's home when the role may not use `area`. The (app) layout checks the
 * path too, but layouts are not re-rendered on client-side navigation, so each
 * protected area guards itself as well.
 */
export async function guardArea(area: Area): Promise<Session> {
  const s = await getSession();
  if (!s) redirect("/demo");
  if (!canUseArea(s.role, area)) redirect(homeFor(s.role));
  return s;
}
