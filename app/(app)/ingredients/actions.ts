"use server";

import { logActivity } from "@/lib/activity";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/auth";
import { UNITS, CATEGORIES } from "@/lib/labels";
import type { IngredientCategory, Unit } from "@/app/generated/prisma/enums";

type ActionState = { error?: string } | null;

async function requireUser() {
  const userId = await requireUserId("ingredients");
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

/** Empty/missing -> fallback; otherwise must be a finite number >= 0. */
function parseNumber(raw: FormDataEntryValue | null, label: string, fallback = 0): number {
  const s = String(raw ?? "").trim();
  if (s === "") return fallback;
  const n = Number(s);
  if (!Number.isFinite(n)) throw new ValidationError(`${label}: невалидно число`);
  if (n < 0) throw new ValidationError(`${label}: не може да е отрицателно число`);
  return n;
}

/** Empty/missing -> fallback; otherwise must be an integer >= min. */
function parseIntMin(raw: FormDataEntryValue | null, label: string, min: number, fallback: number): number {
  const s = String(raw ?? "").trim();
  if (s === "") return fallback;
  const n = Number(s);
  if (!Number.isInteger(n)) throw new ValidationError(`${label}: трябва да е цяло число`);
  if (n < min) throw new ValidationError(`${label}: трябва да е поне ${min}`);
  return n;
}

function parseForm(formData: FormData) {
  const name = String(formData.get("name") ?? "").trim();
  const unit = String(formData.get("unit") ?? "").trim();
  const category = String(formData.get("category") ?? "").trim();
  if (!name) throw new ValidationError("Наименованието е задължително");
  if (!(UNITS as string[]).includes(unit)) throw new ValidationError("Изберете валидна единица");
  if (!(CATEGORIES as string[]).includes(category)) throw new ValidationError("Изберете валидна категория");
  const parLevel = parseNumber(formData.get("parLevel"), "Минимален запас");
  const costPerUnit = parseNumber(formData.get("costPerUnit"), "Цена за единица");
  const coverDays = parseIntMin(formData.get("coverDays"), "Дни покритие", 1, 7);
  const leadTimeDays = parseIntMin(formData.get("leadTimeDays"), "Срок на доставка", 0, 1);
  return { name, unit: unit as Unit, category: category as IngredientCategory, parLevel, costPerUnit, coverDays, leadTimeDays };
}

async function assertUniqueName(userId: string, name: string, exceptId?: string) {
  const dup = await db.ingredient.findFirst({
    where: {
      userId,
      name: { equals: name, mode: "insensitive" },
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    select: { id: true },
  });
  if (dup) throw new ValidationError("Съставка с това наименование вече съществува");
}

export async function createIngredient(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUser();
  try {
    const { name, unit, category, parLevel, costPerUnit, coverDays, leadTimeDays } = parseForm(formData);
    const currentQuantity = parseNumber(formData.get("currentQuantity"), "Текуща наличност");
    const preferredDistributorId = String(formData.get("preferredDistributorId") ?? "").trim();
    await assertUniqueName(userId, name);
    await db.$transaction(async (tx) => {
      const created = await tx.ingredient.create({
        data: { userId, name, unit, category, parLevel, costPerUnit, currentQuantity, coverDays, leadTimeDays },
      });
      if (preferredDistributorId) {
        await tx.distributorIngredient.create({
          data: {
            distributorId: preferredDistributorId,
            ingredientId: created.id,
            lastPrice: costPerUnit > 0 ? costPerUnit : null,
            isPreferred: true,
          },
        });
      }
    });
    await logActivity("ingredient.create", `Добави съставка „${name}“`, "/ingredients");
  } catch (e) {
    return { error: friendlyError(e) };
  }

  revalidatePath("/ingredients");
  revalidatePath("/");
  redirect("/ingredients");
}

export async function updateIngredient(id: string, _prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUser();
  try {
    const { name, unit, category, parLevel, costPerUnit, coverDays, leadTimeDays } = parseForm(formData);
    await assertUniqueName(userId, name, id);
    await db.ingredient.update({
      where: { id },
      data: { name, unit, category, parLevel, costPerUnit, coverDays, leadTimeDays },
    });
  } catch (e) {
    return { error: friendlyError(e) };
  }

  revalidatePath("/ingredients");
  revalidatePath(`/ingredients/${id}`);
  revalidatePath("/");
  redirect(`/ingredients/${id}`);
}

export async function deleteIngredient(id: string, _prev: ActionState, _formData: FormData): Promise<ActionState> {
  await requireUser();
  try {
    const [movements, invoiceLines] = await Promise.all([
      db.stockMovement.count({ where: { ingredientId: id } }),
      db.invoiceLineItem.count({ where: { ingredientId: id } }),
    ]);
    if (movements > 0 || invoiceLines > 0) {
      const why = [
        movements > 0 ? `${movements} движения на наличност` : null,
        invoiceLines > 0 ? `${invoiceLines} реда във фактури` : null,
      ]
        .filter(Boolean)
        .join(" и ");
      return { error: `Съставката не може да бъде изтрита, защото има ${why}.` };
    }
    await db.ingredient.delete({ where: { id } });
  } catch (e) {
    return { error: friendlyError(e) };
  }
  revalidatePath("/ingredients");
  revalidatePath("/");
  redirect("/ingredients");
}

/**
 * Records a manual stock adjustment: sets the ingredient to an absolute new
 * quantity and logs the delta as a StockMovement (reason: manual_adjustment).
 */
export async function adjustStock(ingredientId: string, formData: FormData) {
  await requireUser();
  const newQuantity = Number(formData.get("quantity") ?? 0);

  const ingredient = await db.ingredient.findUnique({
    where: { id: ingredientId },
    select: { currentQuantity: true },
  });
  if (!ingredient) throw new Error("Съставката не е намерена");

  const delta = newQuantity - ingredient.currentQuantity;

  await db.$transaction([
    db.ingredient.update({
      where: { id: ingredientId },
      data: { currentQuantity: newQuantity },
    }),
    db.stockMovement.create({
      data: {
        ingredientId,
        quantityChange: delta,
        reason: "manual_adjustment",
      },
    }),
  ]);

  revalidatePath(`/ingredients/${ingredientId}`);
  revalidatePath("/ingredients");
  revalidatePath("/");
  redirect(`/ingredients/${ingredientId}`);
}

function parsePrice(raw: FormDataEntryValue | null): number | null {
  const s = String(raw ?? "").trim();
  if (s === "") return null;
  const n = Number(s);
  if (!Number.isFinite(n) || n < 0) throw new Error("Невалидна цена");
  return n;
}

export async function linkDistributor(ingredientId: string, formData: FormData) {
  await requireUser();
  const distributorId = String(formData.get("distributorId") ?? "").trim();
  const lastPrice = parsePrice(formData.get("lastPrice"));

  if (!distributorId) throw new Error("Изберете доставчик");

  await db.distributorIngredient.upsert({
    where: { distributorId_ingredientId: { distributorId, ingredientId } },
    create: { distributorId, ingredientId, lastPrice },
    update: { lastPrice },
  });

  revalidatePath(`/ingredients/${ingredientId}`);
  redirect(`/ingredients/${ingredientId}`);
}

/** Updates the price of an already-linked distributor. */
export async function updateLinkPrice(ingredientId: string, distributorId: string, formData: FormData) {
  await requireUser();
  const lastPrice = parsePrice(formData.get("lastPrice"));

  await db.distributorIngredient.update({
    where: { distributorId_ingredientId: { distributorId, ingredientId } },
    data: { lastPrice },
  });

  revalidatePath(`/ingredients/${ingredientId}`);
  redirect(`/ingredients/${ingredientId}`);
}

/** Makes one linked distributor the preferred one; all other links of the ingredient become non-preferred. */
export async function setPreferredDistributor(ingredientId: string, distributorId: string) {
  await requireUser();
  await db.$transaction([
    db.distributorIngredient.updateMany({
      where: { ingredientId },
      data: { isPreferred: false },
    }),
    db.distributorIngredient.update({
      where: { distributorId_ingredientId: { distributorId, ingredientId } },
      data: { isPreferred: true },
    }),
  ]);

  revalidatePath(`/ingredients/${ingredientId}`);
  redirect(`/ingredients/${ingredientId}`);
}

export async function unlinkDistributor(ingredientId: string, distributorId: string) {
  await requireUser();
  await db.distributorIngredient.delete({
    where: { distributorId_ingredientId: { distributorId, ingredientId } },
  });

  revalidatePath(`/ingredients/${ingredientId}`);
  redirect(`/ingredients/${ingredientId}`);
}
