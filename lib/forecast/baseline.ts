/**
 * Pure baseline sales forecast (no DB, no I/O).
 * Days are handled as "YYYY-MM-DD" keys in the restaurant's calendar so that
 * timezone shifts cannot move a sale to a neighbouring day.
 */

export type SalesRow = { recipeId: string; date: Date; quantity: number };
export type RecipeInfo = { id: string; name: string; sellingPrice: number };

export type DayForecast = {
  date: string; // YYYY-MM-DD
  recipeId: string | null; // null = revenue row
  baseline: number;
  low: number;
  high: number;
};

export const HORIZON_DAYS = 14;
const HISTORY_WEEKS = 8;
const Z80 = 1.28; // 80% band

/** Bulgarian public holidays 2026 (Orthodox Easter 10-13 Apr), treated like a Saturday. */
export const BG_HOLIDAYS_2026 = new Set<string>([
  "2026-01-01",
  "2026-03-03",
  "2026-04-10",
  "2026-04-11",
  "2026-04-12",
  "2026-04-13",
  "2026-05-01",
  "2026-05-06",
  "2026-05-24",
  "2026-09-06",
  "2026-09-22",
  "2026-12-24",
  "2026-12-25",
  "2026-12-26",
  "2026-12-31",
]);

const DAY_MS = 24 * 60 * 60 * 1000;

export function dayKey(d: Date, tz = "Europe/Sofia"): string {
  return d.toLocaleDateString("en-CA", { timeZone: tz }); // YYYY-MM-DD
}

function keyToUtcMs(key: string): number {
  const [y, m, d] = key.split("-").map(Number);
  return Date.UTC(y, m - 1, d);
}

export function addDays(key: string, n: number): string {
  return new Date(keyToUtcMs(key) + n * DAY_MS).toISOString().slice(0, 10);
}

/** 0=Sun..6=Sat; public holidays count as Saturday (6). */
export function dayType(key: string): number {
  if (BG_HOLIDAYS_2026.has(key)) return 6;
  return new Date(keyToUtcMs(key)).getUTCDay();
}

function mean(xs: number[]): number {
  return xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : 0;
}

function std(xs: number[]): number {
  if (xs.length < 2) return 0;
  const m = mean(xs);
  return Math.sqrt(xs.reduce((a, b) => a + (b - m) ** 2, 0) / (xs.length - 1));
}

const round2 = (n: number) => Math.round(n * 100) / 100;

/**
 * @param today   key of the current day; forecast starts tomorrow
 */
export function computeBaseline(
  sales: SalesRow[],
  recipes: RecipeInfo[],
  today: string,
  horizon = HORIZON_DAYS
): DayForecast[] {
  // per recipe: day -> units
  const byRecipe = new Map<string, Map<string, number>>();
  let firstDay: string | null = null;
  for (const s of sales) {
    const k = dayKey(s.date);
    if (k >= today) continue; // only complete past days
    if (!firstDay || k < firstDay) firstDay = k;
    let m = byRecipe.get(s.recipeId);
    if (!m) byRecipe.set(s.recipeId, (m = new Map()));
    m.set(k, (m.get(k) ?? 0) + s.quantity);
  }
  if (!firstDay) return [];

  const histStart = addDays(today, -HISTORY_WEEKS * 7);
  const windowStart = firstDay > histStart ? firstDay : histStart;
  // all calendar days in [windowStart, today)
  const histDays: string[] = [];
  for (let d = windowStart; d < today; d = addDays(d, 1)) histDays.push(d);

  const out: DayForecast[] = [];
  const revenue = new Map<string, { baseline: number; low: number; high: number }>();

  for (const r of recipes) {
    const dayMap = byRecipe.get(r.id) ?? new Map<string, number>();
    const valueOf = (d: string) => dayMap.get(d) ?? 0;

    // trend: last 4 weeks vs previous 4 weeks (only if we have both)
    const last4Start = addDays(today, -28);
    const prev4Start = addDays(today, -56);
    let last = 0;
    let prev = 0;
    for (const d of histDays) {
      if (d >= last4Start) last += valueOf(d);
      else if (d >= prev4Start) prev += valueOf(d);
    }
    const hasBoth = windowStart <= prev4Start;
    let trend = hasBoth && prev > 0 ? last / prev : 1;
    trend = Math.min(1.15, Math.max(0.85, trend));

    const allMean = mean(histDays.map(valueOf));

    for (let i = 1; i <= horizon; i++) {
      const date = addDays(today, i);
      const t = dayType(date);
      const samples = histDays.filter((d) => dayType(d) === t).map(valueOf);
      const base = (samples.length ? mean(samples) : allMean) * trend;
      const sd = std(samples) * Z80;
      const row = {
        baseline: round2(base),
        low: round2(Math.max(0, base - sd)),
        high: round2(base + sd),
      };
      out.push({ date, recipeId: r.id, ...row });
      const rev = revenue.get(date) ?? { baseline: 0, low: 0, high: 0 };
      rev.baseline += row.baseline * r.sellingPrice;
      rev.low += row.low * r.sellingPrice;
      rev.high += row.high * r.sellingPrice;
      revenue.set(date, rev);
    }
  }

  for (const [date, v] of revenue) {
    out.push({
      date,
      recipeId: null,
      baseline: round2(v.baseline),
      low: round2(v.low),
      high: round2(v.high),
    });
  }
  return out;
}
