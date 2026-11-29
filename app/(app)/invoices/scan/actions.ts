"use server";

import { logActivity } from "@/lib/activity";
import { syncAlertsQuietly } from "@/lib/alerts/sync";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/auth";
import type { Unit } from "@/app/generated/prisma/enums";

export type ConfirmLine = {
  action: "existing" | "new" | "skip";
  ingredientId?: string;
  name: string;
  unit: Unit;
  quantity: number;
  unitPrice: number;
};

export type ConfirmPayload = {
  scanId: string;
  distributorId: string; // existing id or "" for new
  newDistributorName: string;
  invoiceNumber: string;
  date: string;
  lines: ConfirmLine[];
};

export async function confirmScan(payload: ConfirmPayload): Promise<{ error: string } | never> {
  const userId = await requireUserId("invoices");
  if (!userId) redirect("/login");

  const scan = await db.invoiceScan.findFirst({ where: { id: payload.scanId, userId } });
  if (!scan) return { error: "Сканирането не е намерено." };
  if (scan.status === "confirmed") redirect("/invoices");

  const lines = payload.lines.filter(
    (l) => l.action !== "skip" && l.quantity > 0 && (l.action === "new" ? l.name.trim() : l.ingredientId)
  );
  if (lines.length === 0) return { error: "Няма редове за добавяне." };
  if (!payload.distributorId && !payload.newDistributorName.trim()) {
    return { error: "Изберете или въведете доставчик." };
  }

  const date = payload.date ? new Date(payload.date) : new Date();
  const invoiceNumber = payload.invoiceNumber.trim() || `СКАН-${scan.id.slice(-6).toUpperCase()}`;

  await db.$transaction(async (tx) => {
    let distributorId = payload.distributorId;
    if (!distributorId) {
      const d = await tx.distributor.create({
        data: { userId, name: payload.newDistributorName.trim() },
      });
      distributorId = d.id;
    } else {
      const ok = await tx.distributor.findFirst({ where: { id: distributorId, userId } });
      if (!ok) throw new Error("Невалиден доставчик");
    }

    const resolved: { ingredientId: string; quantity: number; unitPrice: number; totalPrice: number }[] = [];
    for (const l of lines) {
      let ingredientId = l.ingredientId;
      if (l.action === "new") {
        const ing = await tx.ingredient.create({
          data: {
            userId,
            name: l.name.trim(),
            unit: l.unit,
            category: "other",
            parLevel: 0,
            costPerUnit: l.unitPrice > 0 ? l.unitPrice : 0,
            currentQuantity: 0,
          },
        });
        ingredientId = ing.id;
      } else {
        const ok = await tx.ingredient.findFirst({ where: { id: ingredientId, userId } });
        if (!ok) throw new Error("Невалидна съставка");
      }
      resolved.push({
        ingredientId: ingredientId!,
        quantity: l.quantity,
        unitPrice: l.unitPrice,
        totalPrice: l.quantity * l.unitPrice,
      });
    }

    const totalAmount = resolved.reduce((s, r) => s + r.totalPrice, 0);
    const invoice = await tx.invoice.create({
      data: { distributorId, invoiceNumber, date, totalAmount, lineItems: { create: resolved } },
    });

    // Same side effects as manual entry (invoices/actions.ts createInvoice).
    for (const item of resolved) {
      await tx.ingredient.update({
        where: { id: item.ingredientId },
        data: {
          currentQuantity: { increment: item.quantity },
          costPerUnit: item.unitPrice > 0 ? item.unitPrice : undefined,
        },
      });
      await tx.distributorIngredient.upsert({
        where: { distributorId_ingredientId: { distributorId, ingredientId: item.ingredientId } },
        create: { distributorId, ingredientId: item.ingredientId, lastPrice: item.unitPrice, lastOrderedAt: date },
        update: { lastPrice: item.unitPrice, lastOrderedAt: date },
      });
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

    await tx.invoiceScan.update({
      where: { id: scan.id },
      data: { status: "confirmed", invoiceId: invoice.id },
    });
  });

  await logActivity("invoice.scan", "Потвърди сканирана фактура", "/invoices");
  await syncAlertsQuietly(userId);
  revalidatePath("/invoices");
  revalidatePath("/ingredients");
  revalidatePath("/stock");
  revalidatePath("/");
  redirect("/invoices");
}
