import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { PageTransition } from "@/components/PageTransition";
import { getStockStatsMap } from "@/lib/stock-server";
import { SmartOrderClient } from "./SmartOrderClient";

export default async function SmartOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ ingredientId?: string; distributorId?: string }>;
}) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const { ingredientId, distributorId } = await searchParams;

  const [user, ingredients, distributors] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: { businessName: true },
    }),
    db.ingredient.findMany({
      where: { userId },
      orderBy: { name: "asc" },
      include: {
        distributors: {
          include: {
            distributor: true,
          },
        },
      },
    }),
    db.distributor.findMany({
      where: { userId },
      orderBy: { name: "asc" },
    }),
  ]);

  const statsMap = await getStockStatsMap(ingredients);

  // Determine items to show:
  // Low stock / risk items OR explicitly requested ingredient OR items from requested distributor
  const itemsToInclude = ingredients.filter((ing) => {
    const risk = statsMap.get(ing.id)!.risk;
    // Grey = no usage history yet; still order it if it's below its par level.
    const isLowStock =
      ing.isActive &&
      (risk === "red" || risk === "yellow" || (risk === "grey" && ing.currentQuantity < ing.parLevel));
    const isExplicitIngredient = ing.id === ingredientId;
    const belongsToExplicitDistributor =
      distributorId && ing.distributors.some((d) => d.distributorId === distributorId);

    return isLowStock || isExplicitIngredient || belongsToExplicitDistributor;
  });

  // Group by distributor
  const groupsMap = new Map<string, any>();

  // If a distributorId was passed, ensure its group is initialized even if empty
  if (distributorId) {
    const targetDistributor = distributors.find((d) => d.id === distributorId);
    if (targetDistributor) {
      groupsMap.set(targetDistributor.id, {
        distributor: {
          id: targetDistributor.id,
          name: targetDistributor.name,
          contactName: targetDistributor.contactName,
          phone: targetDistributor.phone,
          email: targetDistributor.email,
        },
        items: [],
      });
    }
  }

  itemsToInclude.forEach((ing) => {
    // Find link matching specified distributorId, or preferred (first) link
    let link = ing.distributors.find((d) => d.distributorId === distributorId) || ing.distributors[0];
    const distributor = link ? link.distributor : null;
    const key = distributor ? distributor.id : "unassigned";

    if (!groupsMap.has(key)) {
      groupsMap.set(key, {
        distributor: distributor
          ? {
              id: distributor.id,
              name: distributor.name,
              contactName: distributor.contactName,
              phone: distributor.phone,
              email: distributor.email,
            }
          : null,
        items: [],
      });
    }

    const group = groupsMap.get(key);
    // Check if ingredient already added
    if (!group.items.some((i: any) => i.ingredientId === ing.id)) {
      group.items.push({
        ingredientId: ing.id,
        name: ing.name,
        unit: ing.unit,
        currentQuantity: ing.currentQuantity,
        parLevel: ing.parLevel,
        suggestedQty: statsMap.get(ing.id)!.suggestedQty || Math.max(1, ing.parLevel - ing.currentQuantity),
        risk: statsMap.get(ing.id)!.risk,
        daysLeft: statsMap.get(ing.id)!.daysLeft,
        lastPrice: link?.lastPrice ?? ing.costPerUnit ?? 0,
      });
    }
  });

  const groups = Array.from(groupsMap.values());

  const allIngredientsList = ingredients.map((i) => ({
    id: i.id,
    name: i.name,
    unit: i.unit,
    currentQuantity: i.currentQuantity,
    parLevel: i.parLevel,
    risk: statsMap.get(i.id)!.risk,
    daysLeft: statsMap.get(i.id)!.daysLeft,
    suggestedQty: statsMap.get(i.id)!.suggestedQty,
    costPerUnit: i.costPerUnit,
    distributors: i.distributors.map((d) => ({
      distributorId: d.distributorId,
      lastPrice: d.lastPrice,
    })),
  }));

  const allDistributorsList = distributors.map((d) => ({
    id: d.id,
    name: d.name,
    contactName: d.contactName,
    phone: d.phone,
    email: d.email,
  }));

  return (
    <PageTransition>
      <div className="mb-6 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Умнo Закупуване</h1>
          <p className="text-xs text-fg-muted">
            Генериране на поръчки към доставчици за съставки и наличности
          </p>
        </div>
      </div>

      <SmartOrderClient
        groups={groups}
        businessName={user?.businessName ?? "Нашият Ресторант"}
        allIngredients={allIngredientsList}
        allDistributors={allDistributorsList}
        initialFocusIngredientId={ingredientId}
      />
    </PageTransition>
  );
}
