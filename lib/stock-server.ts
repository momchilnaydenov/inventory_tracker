import { db } from "@/lib/db";
import { computeStockStats, type StockStats } from "@/lib/stock";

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
    const stats = computeStockStats(ing, moves, firstById.get(ing.id) ?? null, now);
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
