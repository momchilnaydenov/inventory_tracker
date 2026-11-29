import "server-only";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "@/lib/db";
import { canUseArea, type Area, type Role } from "@/lib/permissions";
export type { Role };

const SESSION_COOKIE = "inv_session";

if (!process.env.JWT_SECRET) {
  throw new Error("JWT_SECRET environment variable is required");
}
const SECRET: string = process.env.JWT_SECRET;

export async function hashPassword(password: string) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password: string, hash: string) {
  return bcrypt.compare(password, hash);
}

export function signSession(userId: string) {
  return jwt.sign({ sub: userId }, SECRET, { expiresIn: "30d" });
}

export function verifySessionToken(token: string): { sub: string } | null {
  try {
    return jwt.verify(token, SECRET) as { sub: string };
  } catch {
    return null;
  }
}

export async function createSession(userId: string) {
  const token = signSession(userId);
  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
}

export async function destroySession() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
}

export type Session = {
  /** the logged-in person */
  personId: string;
  /** the restaurant = the owner's User.id. Every data table's `userId` column holds this. */
  tenantId: string;
  role: Role;
  /** linked Staff row (members only) */
  staffId: string | null;
  name: string;
};

// Cached per request: a valid token whose user no longer exists (deleted
// account, reset database) counts as logged out instead of an empty account.
const loadSession = cache(async (id: string): Promise<Session | null> => {
  const u = await db.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      membership: { select: { tenantId: true, role: true, staffId: true, staff: { select: { name: true } } } },
    },
  });
  if (!u) return null;
  if (!u.membership) {
    return { personId: u.id, tenantId: u.id, role: "owner", staffId: null, name: u.email };
  }
  return {
    personId: u.id,
    tenantId: u.membership.tenantId,
    role: u.membership.role as Role,
    staffId: u.membership.staffId,
    name: u.membership.staff?.name ?? u.email,
  };
});

async function sessionPersonId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = verifySessionToken(token);
  // Do not delete the cookie here: this runs during rendering, where Next
  // only allows cookie writes in Server Actions / Route Handlers. An invalid
  // token is simply treated as logged out.
  return payload?.sub ?? null;
}

export async function getSession(): Promise<Session | null> {
  const id = await sessionPersonId();
  return id ? loadSession(id) : null;
}

/**
 * Returns the RESTAURANT id (tenant) of the logged-in person, or null.
 * Historical name: all data tables scope by a `userId` column that holds the
 * owner's id, so for owners this is their own id and for staff it is the
 * owner's id. Use getSession().personId for per-person things (password,
 * notifications).
 */
export async function getSessionUserId(): Promise<string | null> {
  return (await getSession())?.tenantId ?? null;
}

/**
 * Like getSessionUserId, but also returns null when the person's role may not
 * use `area` (see lib/permissions.ts). Use in server actions and API routes.
 */
export async function requireUserId(area?: Area): Promise<string | null> {
  const s = await getSession();
  if (!s) return null;
  if (area && !canUseArea(s.role, area)) return null;
  return s.tenantId;
}

export { SESSION_COOKIE };
