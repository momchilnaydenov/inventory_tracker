"use server";

import { logActivity } from "@/lib/activity";
import { syncAlertsQuietly } from "@/lib/alerts/sync";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/auth";

export async function createInvoice(formData: FormData) {
  const userId = await requireUserId("invoices");
  if (!userId) redirect("/login");

  const distributorId = (formData.get("distributorId") as string)?.trim();
  const invoiceNumber = (formData.get("invoiceNumber") as string)?.trim();
  const dateStr = (formData.get("date") as string)?.trim();
  const date = dateStr ? new Date(dateStr) : new Date();

  const ingredientIds = formData.getAll("ingredientId[]") as string[];
  const quantities = formData.getAll("quantity[]") as string[];
  const unitPrices = formData.getAll("unitPrice[]") as string[];

  if (!distributorId || !invoiceNumber || ingredientIds.length === 0) {
    return;
  }

  let totalAmount = 0;
  const lineItemsData = ingredientIds
    .map((ingId, idx) => {
      const qty = parseFloat(quantities[idx]) || 0;
      const price = parseFloat(unitPrices[idx]) || 0;
      const total = qty * price;
      totalAmount += total;
      return {
        ingredientId: ingId,
        quantity: qty,
        unitPrice: price,
        totalPrice: total,
      };
    })
    .filter((li) => li.ingredientId && li.quantity > 0);

  if (lineItemsData.length === 0) return;

  await db.$transaction(async (tx) => {
    const invoice = await tx.invoice.create({
      data: {
        distributorId,
        invoiceNumber,
        date,
        totalAmount,
        lineItems: {
          create: lineItemsData,
        },
      },
    });

    for (const item of lineItemsData) {
      // 1. Update ingredient stock and latest unit cost
      await tx.ingredient.update({
        where: { id: item.ingredientId },
        data: {
          currentQuantity: { increment: item.quantity },
          costPerUnit: item.unitPrice > 0 ? item.unitPrice : undefined,
        },
      });

      // 2. Update/upsert distributor ingredient contract price
      await tx.distributorIngredient.upsert({
        where: {
          distributorId_ingredientId: {
            distributorId,
            ingredientId: item.ingredientId,
          },
        },
        create: {
          distributorId,
          ingredientId: item.ingredientId,
          lastPrice: item.unitPrice,
          lastOrderedAt: date,
        },
        update: {
          lastPrice: item.unitPrice,
          lastOrderedAt: date,
        },
      });

      // 3. Log stock movement
      await tx.stockMovement.create({
        data: {
          ingredientId: item.ingredientId,
          quantityChange: item.quantity,
          reason: "invoice",
          referenceId: invoice.id,
          timestamp: date,
        },
      });
    }
  });

  await logActivity("invoice.create", "Въведе фактура", "/invoices");
  await syncAlertsQuietly(userId);
  revalidatePath("/invoices");
  revalidatePath("/ingredients");
  revalidatePath("/stock");
  revalidatePath("/");
  redirect("/invoices");
}

