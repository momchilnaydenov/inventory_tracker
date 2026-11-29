"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";
import { homeFor, ROLE_LABELS, type Role } from "@/lib/permissions";

export type AcceptState = { error?: string };

export async function acceptInvite(token: string, _prev: AcceptState, fd: FormData): Promise<AcceptState> {
  const email = String(fd.get("email") ?? "").trim().toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!email || !password) return { error: "Имейлът и паролата са задължителни." };
  if (password.length < 6) return { error: "Паролата трябва да е поне 6 символа." };

  const invite = await db.invite.findUnique({ where: { token } });
  if (!invite || invite.acceptedAt || invite.expiresAt < new Date()) {
    return { error: "Поканата е изтекла или вече е използвана. Поискайте нова." };
  }
  if (await db.user.findUnique({ where: { email }, select: { id: true } })) {
    return { error: "Вече има акаунт с този имейл. Използвайте друг имейл." };
  }

  const passwordHash = await hashPassword(password);
  let userId: string;
  try {
    userId = await db.$transaction(async (tx) => {
      // Claim the invite first so two people cannot use the same link.
      const claimed = await tx.invite.updateMany({
        where: { id: invite.id, acceptedAt: null },
        data: { acceptedAt: new Date() },
      });
      if (claimed.count !== 1) throw new Error("INVITE_TAKEN");
      const staffFree =
        invite.staffId &&
        !(await tx.membership.findUnique({ where: { staffId: invite.staffId }, select: { id: true } }));
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          onboardingCompletedAt: new Date(),
          membership: {
            create: { tenantId: invite.tenantId, role: invite.role, staffId: staffFree ? invite.staffId : null },
          },
        },
      });
      await tx.invite.update({ where: { id: invite.id }, data: { acceptedBy: user.id } });
      await tx.activityLog.create({
        data: {
          tenantId: invite.tenantId,
          actorId: user.id,
          actorName: email,
          action: "team.join",
          summary: `Прие покана като „${ROLE_LABELS[invite.role as Role]}“`,
          href: "/team",
        },
      });
      return user.id;
    });
  } catch (e) {
    if (e instanceof Error && e.message === "INVITE_TAKEN") {
      return { error: "Поканата вече е използвана. Поискайте нова." };
    }
    if (typeof e === "object" && e !== null && "code" in e && e.code === "P2002") {
      return { error: "Вече има акаунт с този имейл. Използвайте друг имейл." };
    }
    throw e;
  }

  await createSession(userId);
  redirect(homeFor(invite.role as Role));
}
