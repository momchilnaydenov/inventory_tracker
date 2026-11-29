"use server";

import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/auth";

/**
 * Logs a sale of `quantitySold` units of a recipe. Creates an Order and
 * deducts each recipe ingredient from stock (StockMovement reason: order),
 * keeping the materialized currentQuantity in sync.
 */
export async function logOrder(recipeId: string, quantitySold: number) {
  const userId = await requireUserId("sales");
  if (!userId) throw new Error("Не сте влезли");
  if (quantitySold <= 0) return;

  const recipe = await db.recipe.findUnique({
    where: { id: recipeId },
    include: { ingredients: true },
  });
  if (!recipe) throw new Error("Рецептата не е намерена");

  const order = await db.order.create({
    data: { recipeId, quantitySold },
  });

  const ops = recipe.ingredients.flatMap((ri) => {
    const consumed = ri.quantityRequired * quantitySold;
    if (consumed === 0) return [];
    return [
      db.ingredient.update({
        where: { id: ri.ingredientId },
        data: { currentQuantity: { decrement: consumed } },
      }),
      db.stockMovement.create({
        data: {
          ingredientId: ri.ingredientId,
          quantityChange: -consumed,
          reason: "order",
          referenceId: order.id,
        },
      }),
    ];
  });

  if (ops.length > 0) {
    await db.$transaction(ops);
  }

  revalidatePath("/orders");
  revalidatePath("/ingredients");
  revalidatePath("/");
}
