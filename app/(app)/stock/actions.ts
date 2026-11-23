"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { Prisma } from "@/app/generated/prisma/client";

/**
 * Bulk stock count: each `qty_<id>` is an absolute new quantity. We set the
 * ingredient's currentQuantity and log the delta as a manual_adjustment
 * StockMovement so history stays consistent.
 */
export async function submitStockCounts(formData: FormData) {
  const userId = await getSessionUserId();
  if (!userId) throw new Error("Не сте влезли");

  const entries: { ingredientId: string; quantity: number }[] = [];
  for (const [key, value] of formData.entries()) {
    if (key.startsWith("qty_") && String(value).trim() !== "") {
      const ingredientId = key.replace("qty_", "");
      const quantity = Number(value);
      if (!isNaN(quantity) && quantity >= 0) {
        entries.push({ ingredientId, quantity });
      }
    }
  }

  if (entries.length === 0) {
    redirect("/stock");
  }

  const ids = entries.map((e) => e.ingredientId);
  const current = await db.ingredient.findMany({
    where: { id: { in: ids } },
    select: { id: true, currentQuantity: true },
  });
  const currentById = new Map(current.map((c) => [c.id, c.currentQuantity]));

  const ops: Prisma.PrismaPromise<unknown>[] = [];
  for (const e of entries) {
    const prev = currentById.get(e.ingredientId);
    if (prev === undefined) continue;
    const delta = e.quantity - prev;
    if (delta === 0) continue;
    ops.push(
      db.ingredient.update({
        where: { id: e.ingredientId },
        data: { currentQuantity: e.quantity },
      }),
      db.stockMovement.create({
        data: {
          ingredientId: e.ingredientId,
          quantityChange: delta,
          reason: "manual_adjustment",
        },
      })
    );
  }

  if (ops.length > 0) {
    await db.$transaction(ops);
  }

  revalidatePath("/stock");
  revalidatePath("/ingredients");
  revalidatePath("/");
  redirect("/stock?saved=1");
}
