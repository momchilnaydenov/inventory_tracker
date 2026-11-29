import { guardArea } from "@/lib/guard";
import Link from "next/link";
import { Package } from "lucide-react";
import { db } from "@/lib/db";
import { canUseArea } from "@/lib/permissions";
import { riskRank } from "@/lib/stock";
import { getStockStatsMap } from "@/lib/stock-server";
import { PageTransition } from "@/components/PageTransition";
import { DashboardClient } from "./DashboardClient";
import { SetupChecklist } from "@/components/SetupChecklist";
import { getSetupProgress } from "@/lib/onboarding/progress";
import { ProfitTiles } from "@/components/ProfitTiles";
import { getProfitSummary } from "@/lib/profit";

export default async function DashboardPage() {
  const session = await guardArea("dashboard");
  const userId = session.tenantId;
  const showMoney = canUseArea(session.role, "profit");

  const ingredients = await db.ingredient.findMany({
    where: { userId, isActive: true },
    orderBy: { name: "asc" },
  });
  const statsMap = await getStockStatsMap(ingredients);

  const setup = await getSetupProgress(userId);
  const checklist =
    session.role === "owner" ? <SetupChecklist items={setup.items} completed={setup.completed} /> : null;

  if (ingredients.length === 0) {
    return (
      <PageTransition>
        {checklist}
        <div className="py-8 text-center">
          <Package className="mx-auto h-10 w-10 text-terracotta" />
          <h1 className="mt-4 text-xl font-semibold">Добре дошли!</h1>
          <p className="mt-2 text-base text-fg-muted">Добавете първите си съставки.</p>
          <Link
            href="/ingredients/new"
            className="mt-6 inline-flex min-h-11 items-center rounded-full bg-terracotta px-6 py-3 text-base font-medium text-white shadow-sm"
          >
            + Добави съставка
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

  const profit = showMoney
    ? await getProfitSummary(userId, "7d")
    : { revenue: 0, foodCost: 0, grossProfit: 0, marginPct: 0, currency: "" };
  const potentialWaste = risks.filter((r) => r.overstock).length;

  const riskSorted = [...atRisk].sort((a, b) => {
    if (a.risk === b.risk) return a.ing.name.localeCompare(b.ing.name);
    return riskRank(a.risk) - riskRank(b.risk);
  });

  return (
    <PageTransition>
      {checklist}
      <DashboardClient
        suppliersTodayCount={supplyLinks.length}
        atRiskCount={atRisk.length}
        potentialWasteCount={potentialWaste}
        riskSorted={riskSorted}
      />
      {showMoney && profit.revenue > 0 && (
        <section className="mt-6">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-base font-semibold">Печалба · 7 дни</h2>
            <Link href="/profit?period=7d" className="inline-flex min-h-11 items-center text-sm font-medium text-terracotta hover:underline">
              Детайли →
            </Link>
          </div>
          <ProfitTiles
            revenue={profit.revenue}
            foodCost={profit.foodCost}
            grossProfit={profit.grossProfit}
            marginPct={profit.marginPct}
            currency={profit.currency}
          />
        </section>
      )}
    </PageTransition>
  );
}



