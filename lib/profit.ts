import { db } from "@/lib/db";

export type ProfitPeriod = "today" | "7d" | "month";

export type DishProfit = {
  recipeId: string;
  name: string;
  quantity: number;
  revenue: number;
  cost: number;
  profit: number;
  marginPct: number;
};

export type ProfitDay = { date: string; label: string; revenue: number; cost: number };

export type ProfitSummary = {
  period: ProfitPeriod;
  currency: string;
  revenue: number;
  foodCost: number;
  grossProfit: number;
  marginPct: number;
  topByProfit: DishProfit[];
  lowestMargin: DishProfit[];
  daily: ProfitDay[];
};

export function parsePeriod(v: string | undefined | null): ProfitPeriod {
  // Default to the last 7 days: "today" is empty until the first sale is entered.
  return v === "today" || v === "month" ? v : "7d";
}

export function formatMoney(value: number, currency: string): string {
  try {
    return new Intl.NumberFormat("bg-BG", { style: "currency", currency }).format(value);
  } catch {
    return `${value.toFixed(2)} ${currency}`;
  }
}

function startOf(d: Date) {
  const r = new Date(d);
  r.setHours(0, 0, 0, 0);
  return r;
}

function dayKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

export async function getProfitSummary(userId: string, period: ProfitPeriod): Promise<ProfitSummary> {
  const now = new Date();
  const today = startOf(now);
  let from = today;
  if (period === "7d") from = new Date(today.getTime() - 6 * 86400000);
  if (period === "month") from = new Date(now.getFullYear(), now.getMonth(), 1);

  const [user, orders] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { currency: true } }),
    db.order.findMany({
      where: { date: { gte: from }, recipe: { userId } },
      include: {
        recipe: {
          select: {
            id: true,
            name: true,
            sellingPrice: true,
            ingredients: {
              select: { quantityRequired: true, ingredient: { select: { costPerUnit: true } } },
            },
          },
        },
      },
    }),
  ]);

  const daily = new Map<string, ProfitDay>();
  for (let d = new Date(from); d <= today; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) {
    daily.set(dayKey(d), {
      date: dayKey(d),
      label: `${String(d.getDate()).padStart(2, "0")}.${String(d.getMonth() + 1).padStart(2, "0")}`,
      revenue: 0,
      cost: 0,
    });
  }

  const dishes = new Map<string, DishProfit>();
  let revenue = 0;
  let foodCost = 0;

  for (const o of orders) {
    const unitCost = o.recipe.ingredients.reduce(
      (s, ri) => s + ri.quantityRequired * ri.ingredient.costPerUnit,
      0
    );
    const rev = o.quantitySold * o.recipe.sellingPrice;
    const cost = o.quantitySold * unitCost;
    revenue += rev;
    foodCost += cost;

    const day = daily.get(dayKey(o.date));
    if (day) {
      day.revenue += rev;
      day.cost += cost;
    }

    const dish = dishes.get(o.recipe.id) ?? {
      recipeId: o.recipe.id,
      name: o.recipe.name,
      quantity: 0,
      revenue: 0,
      cost: 0,
      profit: 0,
      marginPct: 0,
    };
    dish.quantity += o.quantitySold;
    dish.revenue += rev;
    dish.cost += cost;
    dishes.set(o.recipe.id, dish);
  }

  const list = [...dishes.values()].map((d) => {
    const profit = d.revenue - d.cost;
    return { ...d, profit, marginPct: d.revenue > 0 ? (profit / d.revenue) * 100 : 0 };
  });

  const grossProfit = revenue - foodCost;
  return {
    period,
    currency: user?.currency ?? "BGN",
    revenue,
    foodCost,
    grossProfit,
    marginPct: revenue > 0 ? (grossProfit / revenue) * 100 : 0,
    topByProfit: [...list].sort((a, b) => b.profit - a.profit).slice(0, 5),
    lowestMargin: [...list].sort((a, b) => a.marginPct - b.marginPct).slice(0, 5),
    daily: [...daily.values()],
  };
}
