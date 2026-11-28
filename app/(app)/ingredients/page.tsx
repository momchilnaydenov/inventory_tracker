import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { getStockStatsMap } from "@/lib/stock-server";
import { PageTransition } from "@/components/PageTransition";
import { IngredientsClient } from "./IngredientsClient";

export default async function IngredientsPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const ingredients = await db.ingredient.findMany({
    where: { userId },
    orderBy: { name: "asc" },
  });

  const statsMap = await getStockStatsMap(ingredients);
  const items = ingredients.map((ing) => {
    const s = statsMap.get(ing.id)!;
    return {
      id: ing.id,
      name: ing.name,
      unit: ing.unit,
      category: ing.category,
      currentQuantity: ing.currentQuantity,
      parLevel: ing.parLevel,
      costPerUnit: ing.costPerUnit,
      risk: s.risk,
      daysLeft: s.daysLeft,
    };
  });

  return (
    <PageTransition>
      <IngredientsClient ingredients={items} />
    </PageTransition>
  );
}

