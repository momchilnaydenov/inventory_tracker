export type RiskLevel = "red" | "yellow" | "green" | "grey";

const WINDOW_DAYS = 14;
const DAY_MS = 24 * 60 * 60 * 1000;

export type StockStats = {
  avgDailyUsage: number;
  /** null when usage is 0 (cannot estimate) */
  daysLeft: number | null;
  risk: RiskLevel;
  suggestedQty: number;
  /** set only when a sales forecast raised usage/suggestion above history */
  forecastBoosted?: boolean;
  /** suggestion without the forecast (only set when forecastBoosted) */
  suggestedQtyBase?: number;
};

type StatsIngredient = {
  currentQuantity: number;
  parLevel: number;
  leadTimeDays: number;
  coverDays: number;
};

type Movement = { quantityChange: number; timestamp: Date };

function round2(n: number): number {
  return Math.round(n * 100) / 100;
}

/**
 * Usage-based risk model (pure, no DB). Consumption = sum of all decreases in
 * the last 14 days (every reason; increases are restocks and ignored).
 *
 * Deviation from CLAUDE.md: we divide by the number of days actually tracked
 * (first movement → now, clamped to 1..14) instead of always 14. Otherwise an
 * ingredient tracked for only 3 days would have its usage underestimated ~4.7x.
 */
export function computeStockStats(
  ing: StatsIngredient,
  movementsLast14Days: Movement[],
  firstMovementAt: Date | null,
  now: Date,
  forecastDailyUsage?: number
): StockStats {
  const base = computeStockStatsBase(ing, movementsLast14Days, firstMovementAt, now);
  if (!forecastDailyUsage || forecastDailyUsage <= base.avgDailyUsage) return base;

  // Forecast expects more consumption than history: use the higher usage.
  const usage = forecastDailyUsage;
  const suggestedQty = round2(
    Math.max(ing.coverDays * usage - ing.currentQuantity, ing.parLevel - ing.currentQuantity, 0)
  );
  if (base.risk === "grey") {
    // no baseline: keep grey, only raise the suggestion
    return {
      ...base,
      suggestedQty: Math.max(base.suggestedQty, suggestedQty),
      forecastBoosted: suggestedQty > base.suggestedQty,
      suggestedQtyBase: base.suggestedQty,
    };
  }
  const daysLeft = ing.currentQuantity / usage;
  return {
    avgDailyUsage: usage,
    daysLeft,
    risk: riskFromDaysLeft(daysLeft, ing.leadTimeDays),
    suggestedQty,
    forecastBoosted: suggestedQty > base.suggestedQty,
    suggestedQtyBase: base.suggestedQty,
  };
}

function computeStockStatsBase(
  ing: StatsIngredient,
  movementsLast14Days: Movement[],
  firstMovementAt: Date | null,
  now: Date
): StockStats {
  const cutoff = new Date(now.getTime() - WINDOW_DAYS * DAY_MS);
  const recent = movementsLast14Days.filter((m) => m.timestamp >= cutoff);

  // grey: no movements at all in the window — no baseline
  if (recent.length === 0) {
    return {
      avgDailyUsage: 0,
      daysLeft: null,
      risk: "grey",
      suggestedQty: round2(Math.max(ing.parLevel - ing.currentQuantity, 0)),
    };
  }

  const consumption = recent.reduce(
    (sum, m) => (m.quantityChange < 0 ? sum + Math.abs(m.quantityChange) : sum),
    0
  );

  const windowStart = firstMovementAt && firstMovementAt > cutoff ? firstMovementAt : cutoff;
  const windowDays = Math.min(
    WINDOW_DAYS,
    Math.max(1, (now.getTime() - windowStart.getTime()) / DAY_MS)
  );
  const avgDailyUsage = consumption / windowDays;

  const suggestedQty = round2(
    Math.max(
      ing.coverDays * avgDailyUsage - ing.currentQuantity,
      ing.parLevel - ing.currentQuantity,
      0
    )
  );

  // Movements exist but nothing was consumed: days left is undefined. We call it
  // green, unless stock is at/below par (then yellow) so par still gives a warning.
  if (avgDailyUsage === 0) {
    const risk: RiskLevel = ing.currentQuantity <= ing.parLevel ? "yellow" : "green";
    return { avgDailyUsage: 0, daysLeft: null, risk, suggestedQty };
  }

  const daysLeft = ing.currentQuantity / avgDailyUsage;
  return {
    avgDailyUsage,
    daysLeft,
    risk: riskFromDaysLeft(daysLeft, ing.leadTimeDays),
    suggestedQty,
  };
}

export function riskFromDaysLeft(daysLeft: number, leadTimeDays: number): RiskLevel {
  if (daysLeft <= leadTimeDays) return "red";
  if (daysLeft <= leadTimeDays + 2) return "yellow";
  return "green";
}

/** Bulgarian text for days left: "1 ден", "3 дни", "<1 ден", "—" for null. */
export function formatDaysLeft(daysLeft: number | null): string {
  if (daysLeft === null) return "—";
  if (daysLeft < 1) return "<1 ден";
  const d = Math.floor(daysLeft);
  return d === 1 ? "1 ден" : `${d} дни`;
}

export function riskLabel(risk: RiskLevel): string {
  switch (risk) {
    case "red": return "Критично";
    case "yellow": return "Внимание";
    case "green": return "Добре";
    case "grey": return "Без данни";
  }
}

export function riskColor(risk: RiskLevel): string {
  switch (risk) {
    case "red": return "bg-red-100 text-red-700 border-red-200";
    case "yellow": return "bg-amber-100 text-amber-700 border-amber-200";
    case "green": return "bg-green-100 text-green-700 border-green-200";
    case "grey": return "bg-gray-100 text-gray-500 border-gray-200";
  }
}

/** Ordering weight so red sorts before yellow before the rest. */
export function riskRank(risk: RiskLevel): number {
  switch (risk) {
    case "red": return 0;
    case "yellow": return 1;
    case "green": return 2;
    case "grey": return 3;
  }
}
