"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, hashPassword } from "@/lib/auth";

export type RegisterState = { error?: string };

export async function registerAction(
  _prevState: RegisterState,
  formData: FormData
): Promise<RegisterState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const restaurantName = String(formData.get("restaurantName") ?? "").trim();

  if (!email || !password || !restaurantName) {
    return { error: "Всички полета са задължителни." };
  }
  if (password.length < 6) {
    return { error: "Паролата трябва да е поне 6 символа." };
  }

  const existing = await db.user.findUnique({ where: { email } });
  if (existing) {
    return { error: "Вече съществува акаунт с този имейл." };
  }

  const passwordHash = await hashPassword(password);
  let user: Awaited<ReturnType<typeof db.user.create>>;
  try {
    user = await db.user.create({
      data: {
        email,
        passwordHash,
        businessName: restaurantName,
      },
    });
  } catch (e) {
    if (typeof e === "object" && e !== null && "code" in e && e.code === "P2002") {
      return { error: "Вече съществува акаунт с този имейл." };
    }
    throw e;
  }

  await createSession(user.id);
  redirect("/onboarding");
}
