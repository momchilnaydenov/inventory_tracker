import "server-only";
import { db } from "@/lib/db";
import type { Prisma } from "@/app/generated/prisma/client";

const CATEGORY_ORDER = ["produce", "meat", "dairy", "dry_goods", "frozen", "bakery", "beverage", "bar", "cleaning", "other"];

/** Categories in which the user has ingredients, in a stable order. */
export async function countCategories(userId: string): Promise<string[]> {
  const rows = await db.ingredient.findMany({
    where: { userId, isActive: true },
    select: { category: true },
    distinct: ["category"],
  });
  const present = rows.map((r) => r.category as string);
  return CATEGORY_ORDER.filter((c) => present.includes(c));
}

/**
 * Same semantics as app/(app)/stock/actions.ts submitStockCounts: absolute
 * quantities set currentQuantity and log the delta as a manual_adjustment.
 */
export async function applyCounts(userId: string, entries: { ingredientId: string; quantity: number }[]) {
  if (!entries.length) return;
  const current = await db.ingredient.findMany({
    where: { userId, id: { in: entries.map((e) => e.ingredientId) } },
    select: { id: true, currentQuantity: true },
  });
  const byId = new Map(current.map((c) => [c.id, c.currentQuantity]));
  const ops: Prisma.PrismaPromise<unknown>[] = [];
  for (const e of entries) {
    const prev = byId.get(e.ingredientId);
    if (prev === undefined) continue;
    const delta = e.quantity - prev;
    if (delta === 0) continue;
    ops.push(
      db.ingredient.update({ where: { id: e.ingredientId }, data: { currentQuantity: e.quantity } }),
      db.stockMovement.create({
        data: { ingredientId: e.ingredientId, quantityChange: delta, reason: "manual_adjustment" },
      }),
    );
  }
  if (ops.length) await db.$transaction(ops);
}
