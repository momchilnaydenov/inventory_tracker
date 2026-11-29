"use server";

import { db } from "@/lib/db";
import { requireUserId } from "@/lib/auth";
import type { IngredientCategory, Unit } from "@/app/generated/prisma/enums";
import { revalidatePath } from "next/cache";

const CATEGORY_MAP: Record<string, IngredientCategory> = {
  "плодове и зеленчуци": "produce",
  зеленчуци: "produce",
  плодове: "produce",
  produce: "produce",
  месо: "meat",
  meat: "meat",
  млечни: "dairy",
  dairy: "dairy",
  "сухи стоки": "dry_goods",
  dry_goods: "dry_goods",
  напитки: "beverage",
  beverage: "beverage",
  beverages: "beverage",
  бар: "bar",
  bar: "bar",
};

const UNIT_MAP: Record<string, Unit> = {
  кг: "kg",
  kg: "kg",
  л: "l",
  l: "l",
  бр: "piece",
  оп: "piece",
  piece: "piece",
  г: "g",
  g: "g",
  мл: "ml",
  ml: "ml",
};

function mapUnit(raw: string | undefined): Unit | null {
  const key = (raw ?? "").toLowerCase().trim();
  return UNIT_MAP[key] ?? null;
}

export interface ImportRow {
  name: string;
  unit: string;
  category: string;
  stock: number;
  par: number;
}

export interface ImportResult {
  created: number;
  updated: number;
  skipped: number;
  errors: string[];
}

export async function importIngredients(rows: ImportRow[]): Promise<ImportResult> {
  const userId = await requireUserId("ingredients");
  if (!userId) throw new Error("Не сте влезли");

  let created = 0;
  let updated = 0;
  let skipped = 0;
  const errors: string[] = [];

  for (const row of rows) {
    if (!row.name?.trim()) {
      errors.push("Пропуснат ред: липсва наименование");
      skipped++;
      continue;
    }

    const category: IngredientCategory =
      CATEGORY_MAP[row.category?.toLowerCase?.().trim() ?? ""] ?? "dry_goods";
    const stock = !isNaN(row.stock) && row.stock >= 0 ? row.stock : null;
    const par = isNaN(row.par) ? 0 : row.par;

    const existing = await db.ingredient.findFirst({
      where: { userId, name: { equals: row.name.trim(), mode: "insensitive" } },
    });

    if (existing) {
      const mappedUnit = mapUnit(row.unit);
      await db.ingredient.update({
        where: { id: existing.id },
        data: {
          unit: mappedUnit ?? existing.unit,
          category,
          parLevel: isNaN(row.par) ? existing.parLevel : par,
          ...(stock != null ? { currentQuantity: stock } : {}),
        },
      });
      if (stock != null && stock !== existing.currentQuantity) {
        await db.stockMovement.create({
          data: {
            ingredientId: existing.id,
            quantityChange: stock - existing.currentQuantity,
            reason: "manual_adjustment",
          },
        });
      }
      updated++;
    } else {
      const ing = await db.ingredient.create({
        data: {
          userId,
          name: row.name.trim(),
          unit: mapUnit(row.unit) ?? "piece",
          category,
          parLevel: par,
          currentQuantity: stock ?? 0,
        },
      });
      if (stock != null && stock > 0) {
        await db.stockMovement.create({
          data: { ingredientId: ing.id, quantityChange: stock, reason: "manual_adjustment" },
        });
      }
      created++;
    }
  }

  revalidatePath("/ingredients");
  revalidatePath("/");
  return { created, updated, skipped, errors };
}
