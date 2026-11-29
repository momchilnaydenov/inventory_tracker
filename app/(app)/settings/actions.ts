"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSession, requireUserId, hashPassword, verifyPassword, destroySession } from "@/lib/auth";

export async function updateBusinessSettings(formData: FormData) {
  const userId = await requireUserId("restaurant");
  if (!userId) throw new Error("Не сте влезли");

  const businessName = String(formData.get("businessName") ?? "").trim();
  const currency = String(formData.get("currency") ?? "").trim();

  if (!businessName) throw new Error("Названието е задължително");

  await db.user.update({
    where: { id: userId },
    data: { businessName, currency: currency || "BGN" },
  });

  revalidatePath("/settings");
}

export async function changePassword(formData: FormData): Promise<{ error?: string }> {
  // the person's own password, not the restaurant owner's
  const userId = (await getSession())?.personId;
  if (!userId) return { error: "Не сте влезли" };

  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");

  if (next.length < 6) return { error: "Новата парола трябва да е поне 6 символа" };

  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) return { error: "Потребителят не е намерен" };

  const valid = await verifyPassword(current, user.passwordHash);
  if (!valid) return { error: "Текущата парола е грешна" };

  await db.user.update({
    where: { id: userId },
    data: { passwordHash: await hashPassword(next) },
  });

  return {};
}

export async function signOutAction() {
  await destroySession();
  redirect("/login");
}
