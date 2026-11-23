import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { riskRank } from "@/lib/stock";
import { getStockStatsMap } from "@/lib/stock-server";
import { PageTransition } from "@/components/PageTransition";
import { DashboardClient } from "./DashboardClient";

export default async function DashboardPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const ingredients = await db.ingredient.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
  });
  const statsMap = await getStockStatsMap(ingredients);

  if (ingredients.length === 0) {
    return (
      <PageTransition>
        <div className="py-8 text-center">
          <p className="text-4xl">📦</p>
          <h1 className="mt-4 text-xl font-semibold">Welcome / Добре дошли!</h1>
          <p className="mt-2 text-sm text-fg-muted">
            Add your first ingredients to get started. / Добавете първите си съставки.
          </p>
          <Link
            href="/ingredients/new"
            className="mt-6 inline-block rounded-full bg-terracotta px-6 py-3 text-sm font-medium text-white shadow"
          >
            + Add Ingredient
          </Link>
        </div>
      </PageTransition>
    );
  }

  const risks = ingredients.map((ing) => {
    const s = statsMap.get(ing.id)!;
    return {
    ing: {
      id: ing.id,
      name: ing.name,
      currentQuantity: ing.currentQuantity,
      unit: ing.unit,
      category: ing.category,
    },
    risk: s.risk,
    suggested: s.suggestedQty,
    daysLeft: s.daysLeft,
    overstock: s.avgDailyUsage > 0 && ing.currentQuantity > 2 * s.avgDailyUsage * 7,
  };
  });

  const atRisk = risks.filter((r) => r.risk === "red" || r.risk === "yellow");
  const redYellowIds = atRisk.map((r) => r.ing.id);

  const supplyLinks = redYellowIds.length
    ? await db.distributorIngredient.findMany({
        where: { ingredientId: { in: redYellowIds } },
        select: { distributorId: true },
        distinct: ["distributorId"],
      })
    : [];

  const potentialWaste = risks.filter((r) => r.overstock).length;

  const riskSorted = [...atRisk].sort((a, b) => {
    if (a.risk === b.risk) return a.ing.name.localeCompare(b.ing.name);
    return riskRank(a.risk) - riskRank(b.risk);
  });

  return (
    <PageTransition>
      <DashboardClient
        suppliersTodayCount={supplyLinks.length}
        atRiskCount={atRisk.length}
        potentialWasteCount={potentialWaste}
        riskSorted={riskSorted}
      />
    </PageTransition>
  );
}



