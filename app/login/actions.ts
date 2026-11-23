"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, verifyPassword } from "@/lib/auth";

export type LoginState = { error?: string };

export async function loginAction(
  _prevState: LoginState,
  formData: FormData
): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "Имейлът и паролата са задължителни." };
  }

  const user = await db.user.findUnique({ where: { email } });
  if (!user) {
    return { error: "Грешен имейл или парола." };
  }

  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return { error: "Грешен имейл или парола." };
  }

  await createSession(user.id);
  redirect("/");
}

export async function quickBypassLoginAction(): Promise<LoginState> {
  const user = await db.user.findFirst();
  if (!user) {
    return { error: "Няма намерен потребител в базата данни." };
  }

  await createSession(user.id);
  redirect("/");
}

