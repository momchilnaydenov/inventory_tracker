import { db } from "@/lib/db";
import { getStockStatsMap } from "@/lib/stock-server";
import { getProfitSummary, type ProfitPeriod } from "@/lib/profit";
import { computeMonth, monthRevenue, labourCost } from "@/lib/payroll/service";

// Read-only tools for the assistant. Every function takes the session userId
// and only ever queries rows belonging to that user.

export type AssistantLink = { label: string; path: string };

const STATIC_PATHS = new Set([
  "/stock",
  "/ingredients",
  "/invoices",
  "/invoices/scan",
  "/stock/waste",
  "/orders/purchase",
  "/distributors",
  "/orders",
  "/recipes",
  "/profit",
  "/forecast",
  "/payroll",
  "/payroll/staff",
  "/payroll/shifts",
  "/payroll/runs",
]);

export function isAllowedPath(path: string): boolean {
  if (STATIC_PATHS.has(path)) return true;
  return /^\/ingredients\/[A-Za-z0-9_-]{1,64}$/.test(path);
}

const r2 = (n: number) => Math.round(n * 100) / 100;

async function userCurrency(userId: string) {
  const u = await db.user.findUnique({ where: { id: userId }, select: { currency: true } });
  return u?.currency ?? "EUR";
}

export async function getStockRisks(userId: string) {
  const ingredients = await db.ingredient.findMany({
    where: { userId, isActive: true },
    orderBy: { name: "asc" },
  });
  const stats = await getStockStatsMap(ingredients);
  const items = ingredients
    .map((i) => ({ i, s: stats.get(i.id)! }))
    .filter(({ s }) => s.risk === "red" || s.risk === "yellow")
    .sort((a, b) => (a.s.risk === b.s.risk ? a.i.name.localeCompare(b.i.name) : a.s.risk === "red" ? -1 : 1))
    .slice(0, 40)
    .map(({ i, s }) => ({
      id: i.id,
      name: i.name,
      risk: s.risk === "red" ? "червено" : "жълто",
      stock: r2(i.currentQuantity),
      unit: i.unit,
      daysLeft: s.daysLeft == null ? null : r2(s.daysLeft),
      leadTimeDays: i.leadTimeDays,
      suggestedQty: r2(s.suggestedQty),
    }));
  return { count: items.length, totalActiveIngredients: ingredients.length, items };
}

export async function getSuggestedOrders(userId: string) {
  const ingredients = await db.ingredient.findMany({
    where: { userId, isActive: true },
    orderBy: { name: "asc" },
    include: { distributors: { include: { distributor: true } } },
  });
  const stats = await getStockStatsMap(ingredients);
  const currency = await userCurrency(userId);
  const groups = new Map<string, { distributor: string | null; phone: string | null; items: unknown[]; estimatedCost: number }>();

  for (const ing of ingredients) {
    const s = stats.get(ing.id)!;
    const needs =
      s.risk === "red" || s.risk === "yellow" || (s.risk === "grey" && ing.currentQuantity < ing.parLevel);
    if (!needs) continue;
    const link = ing.distributors.find((d) => d.isPreferred) ?? ing.distributors[0];
    const key = link ? link.distributor.id : "none";
    const qty = s.suggestedQty || Math.max(1, ing.parLevel - ing.currentQuantity);
    const price = link?.lastPrice ?? ing.costPerUnit ?? 0;
    const g =
      groups.get(key) ??
      { distributor: link ? link.distributor.name : null, phone: link?.distributor.phone ?? null, items: [], estimatedCost: 0 };
    g.items.push({ name: ing.name, qty: r2(qty), unit: ing.unit, unitPrice: r2(price), risk: s.risk });
    g.estimatedCost = r2(g.estimatedCost + qty * price);
    groups.set(key, g);
  }
  const list = [...groups.values()];
  return {
    currency,
    distributorCount: list.filter((g) => g.distributor).length,
    totalEstimatedCost: r2(list.reduce((a, g) => a + g.estimatedCost, 0)),
    groups: list,
  };
}

export async function getForecast(userId: string) {
  const run = await db.forecastRun.findFirst({
    where: { userId, status: "done" },
    orderBy: { createdAt: "desc" },
  });
  if (!run) return { available: false, message: "Няма направена прогноза." };
  const today = new Date();
  today.setUTCHours(0, 0, 0, 0);
  const to = new Date(today.getTime() + 14 * 86400000);
  const [rows, events, user] = await Promise.all([
    db.forecast.findMany({
      where: { runId: run.id, recipeId: null, date: { gte: today, lte: to } },
      orderBy: { date: "asc" },
      take: 14,
    }),
    db.event.findMany({
      where: { userId, date: { gte: today, lte: to } },
      orderBy: { date: "asc" },
      take: 20,
    }),
    db.user.findUnique({ where: { id: userId }, select: { currency: true } }),
  ]);
  return {
    available: true,
    currency: user?.currency ?? "EUR",
    runCreatedAt: run.createdAt.toISOString().slice(0, 10),
    summary: run.summary,
    days: rows.map((f) => ({
      date: f.date.toISOString().slice(0, 10),
      revenue: Math.round(f.value),
      low: Math.round(f.low),
      high: Math.round(f.high),
      eventUpliftPct: Math.round(f.eventUplift * 100),
    })),
    totalRevenue14d: Math.round(rows.reduce((a, f) => a + f.value, 0)),
    events: events.map((e) => ({
      date: e.date.toISOString().slice(0, 10),
      name: e.name,
      venue: e.venue,
      type: e.type,
      upliftPct: e.upliftPct,
    })),
  };
}

export async function getProfit(userId: string, period: ProfitPeriod) {
  const p = await getProfitSummary(userId, period);
  const d = (x: { name: string; quantity: number; revenue: number; profit: number; marginPct: number }) => ({
    name: x.name,
    quantity: x.quantity,
    revenue: r2(x.revenue),
    profit: r2(x.profit),
    marginPct: r2(x.marginPct),
  });
  return {
    period,
    currency: p.currency,
    revenue: r2(p.revenue),
    foodCost: r2(p.foodCost),
    grossProfit: r2(p.grossProfit),
    marginPct: r2(p.marginPct),
    topDishesByProfit: p.topByProfit.slice(0, 5).map(d),
    lowestMarginDishes: p.lowestMargin.slice(0, 5).map(d),
  };
}

export async function getPayrollSummary(userId: string) {
  const now = new Date();
  const month = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const [lines, revenue] = await Promise.all([computeMonth(userId, month), monthRevenue(userId, month)]);
  const cost = lines.reduce((a, l) => a + labourCost(l), 0);
  const hours = lines.reduce((a, l) => a + l.hoursRegular + l.hoursNight + l.hoursHoliday, 0);
  return {
    month,
    currency: "EUR",
    headcount: lines.length,
    labourCost: r2(cost),
    hours: r2(hours),
    revenueThisMonth: r2(revenue),
    labourPctOfRevenue: revenue > 0 ? r2((cost / revenue) * 100) : null,
  };
}

export async function findIngredient(userId: string, query: string) {
  const items = await db.ingredient.findMany({
    where: { userId, name: { contains: query.trim(), mode: "insensitive" } },
    include: { distributors: { include: { distributor: { select: { name: true } } } } },
    take: 5,
  });
  const stats = await getStockStatsMap(items);
  return {
    found: items.length,
    items: items.map((i) => {
      const s = stats.get(i.id)!;
      return {
        id: i.id,
        name: i.name,
        stock: r2(i.currentQuantity),
        unit: i.unit,
        parLevel: i.parLevel,
        costPerUnit: r2(i.costPerUnit),
        risk: s.risk,
        daysLeft: s.daysLeft == null ? null : r2(s.daysLeft),
        suggestedQty: r2(s.suggestedQty),
        distributors: i.distributors.map((d) => ({
          name: d.distributor.name,
          preferred: d.isPreferred,
          lastPrice: d.lastPrice,
        })),
      };
    }),
  };
}

export async function findDistributor(userId: string, query: string) {
  const items = await db.distributor.findMany({
    where: { userId, name: { contains: query.trim(), mode: "insensitive" } },
    include: { ingredientsSupplied: { include: { ingredient: { select: { name: true, unit: true } } }, take: 25 } },
    take: 5,
  });
  return {
    found: items.length,
    items: items.map((d) => ({
      name: d.name,
      contactName: d.contactName,
      phone: d.phone,
      viber: d.viber,
      email: d.email,
      deliveryDays: d.deliveryDays,
      minOrderAmount: d.minOrderAmount,
      ingredients: d.ingredientsSupplied.map((l) => ({
        name: l.ingredient.name,
        unit: l.ingredient.unit,
        lastPrice: l.lastPrice,
      })),
    })),
  };
}

// ── Anthropic tool definitions ───────────────────────────
const noInput = { type: "object" as const, properties: {}, additionalProperties: false };
const queryInput = {
  type: "object" as const,
  properties: { query: { type: "string", description: "Част от името" } },
  required: ["query"],
  additionalProperties: false,
};

export const TOOL_DEFS = [
  { name: "get_stock_risks", description: "Червени и жълти съставки: наличност, дни до изчерпване, препоръчано количество.", input_schema: noInput },
  { name: "get_suggested_orders", description: "Препоръчани поръчки, групирани по предпочитан доставчик, с приблизителна стойност.", input_schema: noInput },
  { name: "get_forecast", description: "Последна прогноза за оборот за следващите 14 дни и предстоящи събития.", input_schema: noInput },
  {
    name: "get_profit",
    description: "Оборот, себестойност на храната и брутна печалба за период.",
    input_schema: {
      type: "object" as const,
      properties: { period: { type: "string", enum: ["today", "7d", "month"] } },
      required: ["period"],
      additionalProperties: false,
    },
  },
  { name: "get_payroll_summary", description: "Разходи за персонал за текущия месец: сума, часове, брой хора, % от оборота.", input_schema: noInput },
  { name: "find_ingredient", description: "Търси съставка по име: наличност, единица, цена, доставчици.", input_schema: queryInput },
  { name: "find_distributor", description: "Търси доставчик по име: контакти, дни за доставка, доставяни съставки.", input_schema: queryInput },
  {
    name: "suggest_link",
    description:
      "Прикачва бутон-връзка към отговора. Разрешени пътища: /stock, /ingredients, /ingredients/<id>, /invoices, /invoices/scan, /stock/waste, /orders/purchase, /distributors, /orders, /recipes, /profit, /forecast, /payroll, /payroll/staff, /payroll/shifts, /payroll/runs.",
    input_schema: {
      type: "object" as const,
      properties: { label: { type: "string" }, path: { type: "string" } },
      required: ["label", "path"],
      additionalProperties: false,
    },
  },
];

/** Executes a tool call; suggest_link results are pushed into `links`. */
export async function runTool(
  userId: string,
  name: string,
  input: unknown,
  links: AssistantLink[]
): Promise<unknown> {
  const inp = (input ?? {}) as Record<string, unknown>;
  const str = (k: string) => (typeof inp[k] === "string" ? (inp[k] as string).slice(0, 100) : "");
  switch (name) {
    case "get_stock_risks": return getStockRisks(userId);
    case "get_suggested_orders": return getSuggestedOrders(userId);
    case "get_forecast": return getForecast(userId);
    case "get_profit": {
      const p = str("period");
      return getProfit(userId, p === "7d" || p === "month" ? p : "today");
    }
    case "get_payroll_summary": return getPayrollSummary(userId);
    case "find_ingredient": return str("query") ? findIngredient(userId, str("query")) : { error: "липсва query" };
    case "find_distributor": return str("query") ? findDistributor(userId, str("query")) : { error: "липсва query" };
    case "suggest_link": {
      const path = str("path");
      const label = str("label");
      if (!label || !isAllowedPath(path)) return { error: "непозволен път" };
      if (links.length < 3 && !links.some((l) => l.path === path)) links.push({ label, path });
      return { ok: true };
    }
    default:
      return { error: "непознат инструмент" };
  }
}
