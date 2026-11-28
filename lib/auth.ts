import "server-only";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { cookies } from "next/headers";
import { cache } from "react";
import { db } from "@/lib/db";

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

// Cached per request: a valid token whose user no longer exists (deleted
// account, reset database) counts as logged out instead of an empty account.
const userExists = cache(async (id: string) => {
  const u = await db.user.findUnique({ where: { id }, select: { id: true } });
  return u !== null;
});

export async function getSessionUserId(): Promise<string | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const payload = verifySessionToken(token);
  // Do not delete the cookie here: this runs during rendering, where Next
  // only allows cookie writes in Server Actions / Route Handlers. An invalid
  // token is simply treated as logged out.
  if (!payload?.sub) return null;
  return (await userExists(payload.sub)) ? payload.sub : null;
}

/**
 * Returns the authenticated user id or null. The new data model is
 * single-tenant (no per-restaurant scoping), so pages only need the user id
 * to gate access.
 */
export async function requireUserId(): Promise<string | null> {
  return getSessionUserId();
}

export { SESSION_COOKIE };
