"use server";

import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getSession } from "@/lib/auth";
import { assignableRoles, canUseArea, ROLE_LABELS, type Role } from "@/lib/permissions";
import { logActivity } from "@/lib/activity";
import type { ActionState } from "@/components/ActionForm";

const INVITE_DAYS = 7;
const ROLES: Role[] = ["owner", "manager", "chef", "staff"];

async function teamSession() {
  const s = await getSession();
  if (!s || !canUseArea(s.role, "team")) return null;
  return s;
}

export async function createInvite(_prev: ActionState, fd: FormData): Promise<ActionState> {
  const s = await teamSession();
  if (!s) return { error: "Нямате права за това." };

  const role = String(fd.get("role") ?? "") as Role;
  if (!ROLES.includes(role) || !assignableRoles(s.role).includes(role)) {
    return { error: "Не можете да поканите човек с тази роля." };
  }

  const staffIdRaw = String(fd.get("staffId") ?? "").trim();
  let staffId: string | null = null;
  if (staffIdRaw) {
    const staff = await db.staff.findFirst({
      where: { id: staffIdRaw, userId: s.tenantId },
      select: { id: true, membership: { select: { id: true } } },
    });
    if (!staff) return { error: "Служителят не е намерен." };
    if (staff.membership) return { error: "Този служител вече има достъп." };
    staffId = staff.id;
  }

  await db.invite.create({
    data: {
      tenantId: s.tenantId,
      role,
      staffId,
      token: randomBytes(24).toString("base64url"),
      createdById: s.personId,
      expiresAt: new Date(Date.now() + INVITE_DAYS * 24 * 60 * 60 * 1000),
    },
  });
  await logActivity("team.invite", `Създаде покана за роля „${ROLE_LABELS[role]}“`, "/team");
  revalidatePath("/team");
  return null;
}

export async function revokeInvite(id: string, _fd: FormData) {
  const s = await teamSession();
  if (!s) return;
  await db.invite.deleteMany({ where: { id, tenantId: s.tenantId, acceptedAt: null } });
  revalidatePath("/team");
}

async function memberIManage(membershipId: string) {
  const s = await teamSession();
  if (!s) return null;
  const m = await db.membership.findFirst({
    where: { id: membershipId, tenantId: s.tenantId },
    include: { user: { select: { email: true } } },
  });
  if (!m || !assignableRoles(s.role).includes(m.role as Role)) return null;
  return { s, m };
}

export async function changeRole(membershipId: string, fd: FormData) {
  const found = await memberIManage(membershipId);
  if (!found) return;
  const role = String(fd.get("role") ?? "") as Role;
  if (!ROLES.includes(role) || !assignableRoles(found.s.role).includes(role)) return;
  await db.membership.update({ where: { id: membershipId }, data: { role } });
  await logActivity("team.role", `Смени ролята на ${found.m.user.email} на „${ROLE_LABELS[role]}“`, "/team");
  revalidatePath("/team");
}

/** Removes the person's access by deleting their login (their history stays in the activity log). */
export async function removeMember(membershipId: string, _fd: FormData) {
  const found = await memberIManage(membershipId);
  if (!found) return;
  await db.user.delete({ where: { id: found.m.userId } });
  await logActivity("team.remove", `Премахна достъпа на ${found.m.user.email}`, "/team");
  revalidatePath("/team");
}
