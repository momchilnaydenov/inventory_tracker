"use server";

import { logActivity } from "@/lib/activity";
import { syncAlertsQuietly } from "@/lib/alerts/sync";
import { ingredientName, unitLabel } from "@/lib/labels";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/auth";

export async function logWasteAction(formData: FormData) {
  const userId = await requireUserId("stock");
  if (!userId) redirect("/login");

  const ingredientId = (formData.get("ingredientId") as string)?.trim();
  const quantity = parseFloat(formData.get("quantity") as string) || 0;
  const notes = (formData.get("notes") as string)?.trim();

  if (!ingredientId || quantity <= 0) return;
  const ing = await db.ingredient.findFirst({ where: { id: ingredientId, userId }, select: { name: true, unit: true } });
  if (!ing) return;

  await db.$transaction([
    db.ingredient.update({
      where: { id: ingredientId },
      data: {
        currentQuantity: { decrement: quantity },
      },
    }),
    db.stockMovement.create({
      data: {
        ingredientId,
        quantityChange: -quantity,
        reason: "waste",
        referenceId: notes || "Брак / Избракуване",
      },
    }),
  ]);

  await logActivity("stock.waste", `Брак: ${quantity} ${unitLabel(ing.unit)} ${ingredientName(ing.name)}`, "/stock/waste");
  await syncAlertsQuietly(userId);
  revalidatePath("/stock");
  revalidatePath("/ingredients");
  revalidatePath("/");
  redirect("/stock");
}
