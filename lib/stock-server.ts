import { db } from "@/lib/db";
import { computeStockStats, type StockStats } from "@/lib/stock";

/**
 * Forecast-based average daily usage per ingredient (units/day) over its
 * coverDays, from the user's latest forecast run if it is < 3 days old.
 * Returns null when there is no recent forecast.
 */
export async function getForecastUsageMap(
  userId: string,
  ingredients: { id: string; coverDays: number }[]
): Promise<Map<string, number> | null> {
  const run = await db.forecastRun.findFirst({
    where: {
      userId,
      status: "done",
      createdAt: { gte: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) },
    },
    orderBy: { createdAt: "desc" },
    select: { id: true },
  });
  if (!run) return null;

  const [rows, links] = await Promise.all([
    db.forecast.findMany({
      where: { runId: run.id, recipeId: { not: null } },
      select: { recipeId: true, date: true, value: true },
    }),
    db.recipeIngredient.findMany({
      where: { ingredientId: { in: ingredients.map((i) => i.id) } },
      select: { recipeId: true, ingredientId: true, quantityRequired: true },
    }),
  ]);
  if (rows.length === 0) return null;

  const dates = [...new Set(rows.map((r) => r.date.getTime()))].sort((a, b) => a - b);
  const unitsByRecipeDay = new Map<string, Map<number, number>>();
  for (const r of rows) {
    const m = unitsByRecipeDay.get(r.recipeId!) ?? new Map<number, number>();
    m.set(r.date.getTime(), r.value);
    unitsByRecipeDay.set(r.recipeId!, m);
  }
  const linksByIng = new Map<string, typeof links>();
  for (const l of links) {
    const arr = linksByIng.get(l.ingredientId) ?? [];
    arr.push(l);
    linksByIng.set(l.ingredientId, arr);
  }

  const result = new Map<string, number>();
  for (const ing of ingredients) {
    const days = Math.max(1, Math.min(ing.coverDays, dates.length));
    const window = dates.slice(0, days);
    let total = 0;
    for (const l of linksByIng.get(ing.id) ?? []) {
      const m = unitsByRecipeDay.get(l.recipeId);
      if (!m) continue;
      for (const t of window) total += (m.get(t) ?? 0) * l.quantityRequired;
    }
    if (total > 0) result.set(ing.id, total / days);
  }
  return result;
}

export type StockStatsEx = StockStats & { lastCountedAt: Date | null };

type IngredientInput = {
  id: string;
  currentQuantity: number;
  parLevel: number;
  leadTimeDays: number;
  coverDays: number;
};

/**
 * Computes usage-based stats for many ingredients with exactly two queries:
 * one findMany for the last 14 days of movements, one groupBy for each
 * ingredient's first movement. lastCountedAt = latest manual_adjustment in
 * the 14-day window (null if none).
 */
export async function getStockStatsMap(
  ingredients: IngredientInput[]
): Promise<Map<string, StockStatsEx>> {
  const result = new Map<string, StockStatsEx>();
  if (ingredients.length === 0) return result;

  const now = new Date();
  const since = new Date(now.getTime() - 14 * 24 * 60 * 60 * 1000);
  const ids = ingredients.map((i) => i.id);

  // Optional forecast boost (no forecast => behaviour unchanged).
  let forecastUsage: Map<string, number> | null = null;
  try {
    const owner = await db.ingredient.findUnique({
      where: { id: ids[0] },
      select: { userId: true },
    });
    if (owner) forecastUsage = await getForecastUsageMap(owner.userId, ingredients);
  } catch {
    forecastUsage = null;
  }

  const [movements, firsts] = await Promise.all([
    db.stockMovement.findMany({
      where: { ingredientId: { in: ids }, timestamp: { gte: since } },
      select: { ingredientId: true, quantityChange: true, timestamp: true, reason: true },
    }),
    db.stockMovement.groupBy({
      by: ["ingredientId"],
      where: { ingredientId: { in: ids } },
      _min: { timestamp: true },
    }),
  ]);

  const movesById = new Map<string, typeof movements>();
  for (const m of movements) {
    const arr = movesById.get(m.ingredientId);
    if (arr) arr.push(m);
    else movesById.set(m.ingredientId, [m]);
  }
  const firstById = new Map(firsts.map((f) => [f.ingredientId, f._min.timestamp]));

  for (const ing of ingredients) {
    const moves = movesById.get(ing.id) ?? [];
    const stats = computeStockStats(
      ing,
      moves,
      firstById.get(ing.id) ?? null,
      now,
      forecastUsage?.get(ing.id)
    );
    let lastCountedAt: Date | null = null;
    for (const m of moves) {
      if (m.reason === "manual_adjustment" && (!lastCountedAt || m.timestamp > lastCountedAt)) {
        lastCountedAt = m.timestamp;
      }
    }
    result.set(ing.id, { ...stats, lastCountedAt });
  }
  return result;
}
