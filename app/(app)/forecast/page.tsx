import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { PageTransition } from "@/components/PageTransition";
import { EmptyState } from "@/components/EmptyState";
import { getStockStatsMap } from "@/lib/stock-server";
import { addDays, dayKey, HORIZON_DAYS } from "@/lib/forecast/baseline";
import { formatDayBg } from "@/lib/forecast/run";
import {
  RunHeader,
  RevenueChart,
  EventList,
  AddEventForm,
  type ChartDay,
  type EventRow,
} from "./ForecastClient";

export const dynamic = "force-dynamic";

export default async function ForecastPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const today = dayKey(new Date());
  const from = addDays(today, 1);
  const to = addDays(today, HORIZON_DAYS);

  const [user, orderCount, run, events, recipes, ingredients] = await Promise.all([
    db.user.findUnique({ where: { id: userId }, select: { city: true } }),
    db.order.count({ where: { recipe: { userId } } }),
    db.forecastRun.findFirst({
      where: { userId, status: "done" },
      orderBy: { createdAt: "desc" },
    }),
    db.event.findMany({
      where: {
        userId,
        date: { gte: new Date(new Date(`${from}T00:00:00.000Z`).getTime() - 4 * 3600_000), lte: new Date(`${to}T23:59:59.999Z`) },
      },
      orderBy: { date: "asc" },
    }),
    db.recipe.findMany({ where: { userId }, select: { id: true, name: true } }),
    db.ingredient.findMany({ where: { userId, isActive: true } }),
  ]);

  const forecasts = run
    ? await db.forecast.findMany({ where: { runId: run.id }, orderBy: { date: "asc" } })
    : [];

  const eventsByDay = new Map<string, string[]>();
  for (const e of events) {
    const k = dayKey(e.date);
    eventsByDay.set(k, [...(eventsByDay.get(k) ?? []), e.name]);
  }

  const chartData: ChartDay[] = forecasts
    .filter((f) => f.recipeId === null)
    .map((f) => {
      const k = f.date.toISOString().slice(0, 10);
      return {
        date: k,
        label: formatDayBg(k).replace(/^(\S{3})\S*/, "$1"),
        value: f.value,
        baseline: f.baseline,
        band: [f.low, f.high] as [number, number],
        upliftPct: Math.round(f.eventUplift * 100),
        events: eventsByDay.get(k) ?? [],
      };
    });

  // top dishes per day for the next 7 days
  const recipeName = new Map(recipes.map((r) => [r.id, r.name]));
  const days7 = chartData.slice(0, 7).map((d) => d.date);
  const topByDay = days7.map((k) => {
    const rows = forecasts
      .filter((f) => f.recipeId && f.date.toISOString().slice(0, 10) === k)
      .sort((a, b) => b.value - a.value)
      .slice(0, 3);
    return { date: k, rows };
  });

  // ingredients with increased suggestion thanks to forecast
  const statsMap = run ? await getStockStatsMap(ingredients) : new Map();
  const boosted = ingredients
    .map((i) => ({ i, s: statsMap.get(i.id) }))
    .filter((x) => x.s?.forecastBoosted)
    .map((x) => ({
      id: x.i.id,
      name: x.i.name,
      unit: x.i.unit,
      base: x.s.suggestedQtyBase as number,
      now: x.s.suggestedQty as number,
    }));

  const eventRows: EventRow[] = events
    .filter((e) => dayKey(e.date) >= from && dayKey(e.date) <= to)
    .map((e) => ({
    id: e.id,
    name: e.name,
    date: formatDayBg(dayKey(e.date)),
    venue: e.venue,
    distanceKm: e.distanceKm,
    expectedAttendance: e.expectedAttendance,
    upliftPct: e.upliftPct,
    reasoning: e.reasoning,
    sourceUrl: e.sourceUrl,
    origin: e.origin,
    type: e.type,
  }));

  const lastRun = run
    ? run.createdAt.toLocaleString("bg-BG", { timeZone: "Europe/Sofia", dateStyle: "short", timeStyle: "short" })
    : null;

  return (
    <PageTransition>
      <div className="mb-4">
        <h1 className="text-xl font-semibold">Прогноза на продажбите</h1>
        <p className="text-xs text-fg-muted">
          Следващите 14 дни според историята на продажбите и събитията в града
        </p>
      </div>

      <div className="space-y-5">
        <RunHeader
          city={user?.city?.trim() || "София"}
          lastRun={lastRun}
          hasKey={Boolean(process.env.ANTHROPIC_API_KEY)}
        />

        {orderCount === 0 ? (
          <EmptyState
            title="Няма история на продажбите"
            description="За да изчислим прогноза, въведете или импортирайте продажби (Продажби). След това пуснете агента отново."
            actionLabel="Към продажбите"
            actionHref="/orders"
          />
        ) : chartData.length === 0 ? (
          <EmptyState
            title="Още няма прогноза"
            description="Натиснете „Пусни агента“, за да изчислим прогноза за следващите 14 дни."
          />
        ) : (
          <>
            {run?.summary && (
              <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                <h2 className="mb-1 text-sm font-semibold">Обобщение</h2>
                <p className="text-sm">{run.summary}</p>
              </section>
            )}
            <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
              <h2 className="mb-2 text-sm font-semibold">Прогноза за оборота (€ / ден)</h2>
              <RevenueChart data={chartData} />
            </section>
          </>
        )}

        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold">Събития</h2>
          <EventList events={eventRows} />
        </section>

        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <h2 className="mb-3 text-sm font-semibold">Добави събитие</h2>
          <AddEventForm minDate={from} />
        </section>

        {topByDay.some((d) => d.rows.length > 0) && (
          <section>
            <h2 className="mb-2 text-sm font-semibold">Топ ястия по дни (следващите 7 дни)</h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {topByDay.map((d) => (
                <div key={d.date} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                  <p className="text-sm font-semibold">{formatDayBg(d.date)}</p>
                  <ul className="mt-2 space-y-1 text-sm">
                    {d.rows.map((r) => (
                      <li key={r.id} className="flex justify-between gap-2">
                        <span className="truncate">{recipeName.get(r.recipeId!) ?? "—"}</span>
                        <span className="font-medium">{Math.round(r.value)} бр</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </section>
        )}

        {run && (
          <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <h2 className="mb-2 text-sm font-semibold">Съставки с увеличена поръчка заради прогнозата</h2>
            {boosted.length === 0 ? (
              <p className="text-sm text-fg-muted">Прогнозата не променя препоръчаните количества.</p>
            ) : (
              <ul className="divide-y divide-border text-sm">
                {boosted.map((b) => (
                  <li key={b.id} className="flex min-h-11 items-center justify-between gap-2 py-2">
                    <span>{b.name}</span>
                    <span className="text-fg-muted">
                      {b.base} → <span className="font-semibold text-terracotta">{b.now}</span> {b.unit}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </PageTransition>
  );
}
