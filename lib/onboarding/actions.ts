"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { createSession, requireUserId } from "@/lib/auth";
import { RESTAURANT_TYPES, templateFor } from "./templates";
import { applyCounts, countCategories } from "./counts";

async function requireUser() {
  const userId = await requireUserId("restaurant");
  if (!userId) redirect("/login");
  return userId;
}

const LAST_STEP = 6;

/** Persist progress and show the given step. */
export async function goToStep(step: number) {
  const userId = await requireUser();
  const s = Math.max(0, Math.min(LAST_STEP, step));
  await db.user.update({ where: { id: userId }, data: { onboardingStep: s } });
  redirect(`/onboarding?step=${s}`);
}

export async function saveType(formData: FormData) {
  const userId = await requireUser();
  const type = String(formData.get("type") ?? "");
  const city = String(formData.get("city") ?? "").trim() || "София";
  if (!RESTAURANT_TYPES.some((t) => t.value === type)) redirect("/onboarding?step=0&err=type");
  await db.user.update({
    where: { id: userId },
    data: { restaurantType: type, city, onboardingStep: 1 },
  });
  redirect("/onboarding?step=1");
}

export async function addTemplateIngredients(formData: FormData) {
  const userId = await requireUser();
  const user = await db.user.findUnique({ where: { id: userId }, select: { restaurantType: true } });
  const tpl = templateFor(user?.restaurantType);
  const picked = formData.getAll("t").map((v) => Number(v));
  const existing = await db.ingredient.findMany({ where: { userId }, select: { name: true } });
  const have = new Set(existing.map((e) => e.name.trim().toLowerCase()));
  const data = [];
  for (const i of picked) {
    const it = tpl[i];
    if (!it) continue;
    const key = it.name.toLowerCase();
    if (have.has(key)) continue;
    have.add(key);
    data.push({ ...it, userId });
  }
  if (data.length) await db.ingredient.createMany({ data });
  await db.user.update({ where: { id: userId }, data: { onboardingStep: 2 } });
  revalidatePath("/ingredients");
  redirect("/onboarding?step=2");
}

export async function saveDistributors(formData: FormData) {
  const userId = await requireUser();
  const existing = await db.distributor.findMany({ where: { userId }, select: { name: true } });
  const have = new Set(existing.map((e) => e.name.trim().toLowerCase()));
  for (let i = 0; i < 3; i++) {
    const name = String(formData.get(`name${i}`) ?? "").trim();
    if (!name || have.has(name.toLowerCase())) continue;
    have.add(name.toLowerCase());
    await db.distributor.create({
      data: {
        userId,
        name,
        phone: String(formData.get(`phone${i}`) ?? "").trim() || null,
        viber: String(formData.get(`viber${i}`) ?? "").trim() || null,
        deliveryDays: String(formData.get(`deliveryDays${i}`) ?? "").trim() || null,
      },
    });
  }
  await db.user.update({ where: { id: userId }, data: { onboardingStep: 3 } });
  revalidatePath("/distributors");
  redirect("/onboarding?step=3");
}

/** Save counts of one category, then move to the next category or step. */
export async function saveCategoryCount(catIndex: number, formData: FormData) {
  const userId = await requireUser();
  const entries: { ingredientId: string; quantity: number }[] = [];
  for (const [key, value] of formData.entries()) {
    if (!key.startsWith("qty_")) continue;
    const raw = String(value).trim().replace(",", ".");
    if (raw === "") continue;
    const quantity = Number(raw);
    if (Number.isFinite(quantity) && quantity >= 0) entries.push({ ingredientId: key.slice(4), quantity });
  }
  await applyCounts(userId, entries);
  revalidatePath("/stock");
  revalidatePath("/ingredients");
  revalidatePath("/");
  await nextCategory(userId, catIndex);
}

export async function skipCategory(catIndex: number) {
  const userId = await requireUser();
  await nextCategory(userId, catIndex);
}

async function nextCategory(userId: string, catIndex: number) {
  const cats = await countCategories(userId);
  if (catIndex + 1 < cats.length) redirect(`/onboarding?step=3&cat=${catIndex + 1}`);
  await db.user.update({ where: { id: userId }, data: { onboardingStep: 4 } });
  redirect("/onboarding?step=4");
}

export async function completeOnboarding(formData: FormData) {
  const userId = await requireUser();
  await db.user.update({
    where: { id: userId },
    data: { onboardingCompletedAt: new Date(), onboardingStep: LAST_STEP },
  });
  revalidatePath("/", "layout");
  redirect(formData.get("to") === "order" ? "/orders/purchase" : "/");
}

export type DemoState = { error?: string };

export async function demoLoginAction(_prev: DemoState): Promise<DemoState> {
  const user = await db.user.findUnique({ where: { email: "demo@stockline.app" }, select: { id: true } });
  if (!user) return { error: "Демо данните не са заредени" };
  await createSession(user.id);
  redirect("/");
}
