"use server";

import { logActivity } from "@/lib/activity";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/auth";
import { CATEGORIES } from "@/lib/labels";
import type { IngredientCategory } from "@/app/generated/prisma/enums";

type ActionState = { error?: string } | null;

async function requireUser() {
  const userId = await requireUserId("purchasing");
  if (!userId) throw new Error("Не сте влезли");
  return userId;
}

class ValidationError extends Error {}

/** Maps Prisma errors to friendly Bulgarian messages. */
function friendlyError(e: unknown): string {
  if (e instanceof ValidationError) return e.message;
  const code = (e as { code?: string })?.code;
  if (code === "P2025") return "Записът не е намерен. Може вече да е изтрит.";
  if (code === "P2003") return "Записът е свързан с други данни и не може да бъде променен или изтрит.";
  if (code === "P2002") return "Вече съществува запис със същите данни.";
  return "Възникна грешка при запазването. Опитайте отново.";
}

function parse(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  if (!name) throw new ValidationError("Наименованието е задължително");
  const categoryRaw = String(formData.get("category") ?? "").trim();
  if (categoryRaw && !(CATEGORIES as string[]).includes(categoryRaw)) {
    throw new ValidationError("Изберете валидна категория");
  }
  const minRaw = String(formData.get("minOrderAmount") ?? "").trim();
  let minOrderAmount: number | null = null;
  if (minRaw !== "") {
    const n = Number(minRaw);
    if (!Number.isFinite(n)) throw new ValidationError("Минимална поръчка: невалидно число");
    if (n < 0) throw new ValidationError("Минимална поръчка: не може да е отрицателно число");
    minOrderAmount = n;
  }
  return {
    name,
    viber: String(formData.get("viber") ?? "").trim() || null,
    category: (categoryRaw || null) as IngredientCategory | null,
    deliveryDays: String(formData.get("deliveryDays") ?? "").trim() || null,
    minOrderAmount,
    contactName: String(formData.get("contactName") ?? "").trim() || null,
    phone: String(formData.get("phone") ?? "").trim() || null,
    email: String(formData.get("email") ?? "").trim() || null,
    preferredPaymentTerms: String(formData.get("preferredPaymentTerms") ?? "").trim() || null,
    notes: String(formData.get("notes") ?? "").trim() || null,
  };
}

async function assertUniqueName(userId: string, name: string, exceptId?: string) {
  const dup = await db.distributor.findFirst({
    where: {
      userId,
      name: { equals: name, mode: "insensitive" },
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    select: { id: true },
  });
  if (dup) throw new ValidationError("Доставчик с това наименование вече съществува");
}

export async function createDistributor(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUser();
  try {
    const data = parse(formData);
    await assertUniqueName(userId, data.name);
    await db.distributor.create({ data: { ...data, userId } });
    await logActivity("distributor.create", `Добави доставчик „${data.name}“`, "/distributors");
  } catch (e) {
    return { error: friendlyError(e) };
  }
  revalidatePath("/distributors");
  redirect("/distributors");
}

export async function updateDistributor(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUser();
  try {
    const data = parse(formData);
    await assertUniqueName(userId, data.name, id);
    await db.distributor.update({ where: { id }, data });
  } catch (e) {
    return { error: friendlyError(e) };
  }
  revalidatePath("/distributors");
  revalidatePath(`/distributors/${id}`);
  redirect("/distributors");
}

export async function deleteDistributor(id: string, _prev: ActionState, _formData: FormData): Promise<ActionState> {
  await requireUser();
  try {
    const invoices = await db.invoice.count({ where: { distributorId: id } });
    if (invoices > 0) {
      return { error: `Доставчикът не може да бъде изтрит, защото има ${invoices} фактури.` };
    }
    await db.distributor.delete({ where: { id } });
  } catch (e) {
    return { error: friendlyError(e) };
  }
  revalidatePath("/distributors");
  redirect("/distributors");
}
