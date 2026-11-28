import { db } from "@/lib/db";
import { addDays, computeBaseline, dayKey, HORIZON_DAYS } from "./baseline";
import { FORECAST_MODEL, findEvents, saveAgentEvents, NO_KEY_MESSAGE } from "./agent";

const WEEKDAYS = ["Неделя", "Понеделник", "Вторник", "Сряда", "Четвъртък", "Петък", "Събота"];
const MONTHS = ["яну", "фев", "мар", "апр", "май", "юни", "юли", "авг", "сеп", "окт", "ное", "дек"];

export function formatDayBg(key: string): string {
  const [y, m, d] = key.split("-").map(Number);
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
  return `${WEEKDAYS[wd]} ${d} ${MONTHS[m - 1]}`;
}

const EVENT_TYPE_BG: Record<string, string> = {
  concert: "концерт",
  sport: "спортно събитие",
  festival: "фестивал",
  conference: "конференция",
  holiday: "празник",
  private: "частно събитие",
  other: "събитие",
};

export type RunResult = {
  runId: string;
  status: "done" | "failed";
  summary: string;
  agentError?: string;
};

export async function runForecast(
  userId: string,
  opts: { skipAgent?: boolean } = {}
): Promise<RunResult> {
  const run = await db.forecastRun.create({
    data: { userId, status: "running", model: opts.skipAgent ? null : FORECAST_MODEL },
  });

  try {
    const user = await db.user.findUnique({
      where: { id: userId },
      select: { city: true, restaurantType: true },
    });
    const city = user?.city?.trim() || "София";
    const today = dayKey(new Date());
    const from = addDays(today, 1);
    const to = addDays(today, HORIZON_DAYS);

    let agentError: string | undefined;
    if (!opts.skipAgent) {
      const res = await findEvents({ city, from, to, restaurantType: user?.restaurantType });
      if (res.error) agentError = res.error;
      else await saveAgentEvents(userId, res.events, from, to);
    }

    const [recipes, orders, events] = await Promise.all([
      db.recipe.findMany({
        where: { userId },
        select: { id: true, name: true, sellingPrice: true },
      }),
      db.order.findMany({
        where: { recipe: { userId }, date: { gte: new Date(Date.now() - 62 * 24 * 3600 * 1000) } },
        select: { recipeId: true, date: true, quantitySold: true },
      }),
      db.event.findMany({
        where: {
          userId,
          date: {
            gte: new Date(new Date(`${from}T00:00:00.000Z`).getTime() - 4 * 3600_000),
            lte: new Date(`${to}T23:59:59.999Z`),
          },
        },
        orderBy: { date: "asc" },
      }),
    ]);

    const base = computeBaseline(
      orders.map((o) => ({ recipeId: o.recipeId, date: o.date, quantity: o.quantitySold })),
      recipes,
      today
    );
    if (base.length === 0) {
      const summary = "Няма история на продажбите — импортирайте или въведете продажби.";
      await db.forecastRun.update({
        where: { id: run.id },
        data: { status: "done", summary, error: agentError ?? null },
      });
      return { runId: run.id, status: "done", summary, agentError };
    }

    // combined uplift per day: 1 - prod(1 - u)
    const upliftByDay = new Map<string, number>();
    const namesByDay = new Map<string, { name: string; type: string; u: number }[]>();
    for (const e of events) {
      const k = dayKey(e.date);
      if (k < from || k > to) continue;
      const u = Math.min(1, Math.max(-0.5, (e.upliftPct ?? 0) / 100));
      upliftByDay.set(k, 1 - (1 - (upliftByDay.get(k) ?? 0)) * (1 - u));
      const arr = namesByDay.get(k) ?? [];
      arr.push({ name: e.name, type: e.type, u });
      namesByDay.set(k, arr);
    }

    await db.forecast.createMany({
      data: base.map((r) => {
        const uplift = upliftByDay.get(r.date) ?? 0;
        const f = 1 + uplift;
        return {
          runId: run.id,
          userId,
          date: new Date(`${r.date}T00:00:00.000Z`),
          recipeId: r.recipeId,
          baseline: r.baseline,
          eventUplift: uplift,
          value: Math.round(r.baseline * f * 100) / 100,
          low: Math.round(r.low * f * 100) / 100,
          high: Math.round(r.high * f * 100) / 100,
        };
      }),
    });

    const parts: string[] = [];
    for (const [k, u] of [...upliftByDay.entries()].sort()) {
      if (Math.abs(u) < 0.05) continue;
      const evs = (namesByDay.get(k) ?? []).sort((a, b) => b.u - a.u);
      const top = evs[0];
      const label = top ? top.name : "събитие";
      parts.push(`${formatDayBg(k)}: ${u > 0 ? "+" : ""}${Math.round(u * 100)}% (${label})`);
    }
    const summary = parts.length
      ? parts.slice(0, 5).join("; ")
      : "Без значими събития в следващите 14 дни — прогнозата следва обичайния ритъм на седмицата.";

    await db.forecastRun.update({
      where: { id: run.id },
      data: { status: "done", summary, error: agentError ?? null },
    });
    return { runId: run.id, status: "done", summary, agentError };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    await db.forecastRun.update({
      where: { id: run.id },
      data: { status: "failed", error: msg },
    });
    return { runId: run.id, status: "failed", summary: "", agentError: msg };
  }
}

export { NO_KEY_MESSAGE };
