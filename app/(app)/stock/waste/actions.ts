"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";

export async function logWasteAction(formData: FormData) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const ingredientId = (formData.get("ingredientId") as string)?.trim();
  const quantity = parseFloat(formData.get("quantity") as string) || 0;
  const notes = (formData.get("notes") as string)?.trim();

  if (!ingredientId || quantity <= 0) return;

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

  revalidatePath("/stock");
  revalidatePath("/ingredients");
  revalidatePath("/");
  redirect("/stock");
}
