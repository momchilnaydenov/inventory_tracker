import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { getProfitSummary, parsePeriod, formatMoney, type DishProfit } from "@/lib/profit";
import { PageTransition } from "@/components/PageTransition";
import { ProfitTiles } from "@/components/ProfitTiles";
import { Card } from "@/components/ui";
import { ProfitChart } from "./ProfitChart";

const TABS = [
  { key: "today", label: "Днес" },
  { key: "7d", label: "7 дни" },
  { key: "month", label: "Месец" },
] as const;

function DishList({ title, dishes, currency }: { title: string; dishes: DishProfit[]; currency: string }) {
  return (
    <Card>
      <h2 className="text-base font-semibold text-fg mb-3">{title}</h2>
      {dishes.length === 0 ? (
        <p className="text-sm text-fg-muted">Няма продажби за периода.</p>
      ) : (
        <ol className="flex flex-col divide-y divide-border/60">
          {dishes.map((d, i) => (
            <li key={d.recipeId} className="flex items-center justify-between gap-3 py-2.5 min-h-11">
              <div className="min-w-0">
                <p className="text-base font-medium text-fg truncate">
                  {i + 1}. {d.name}
                </p>
                <p className="text-sm text-fg-muted">{d.quantity} продадени</p>
              </div>
              <div className="text-right shrink-0">
                <p className={`text-base font-semibold tabular-nums ${d.profit >= 0 ? "text-sage-dark" : "text-brick-dark"}`}>
                  {formatMoney(d.profit, currency)}
                </p>
                <p className="text-sm text-fg-muted tabular-nums">{d.marginPct.toFixed(1)}% марж</p>
              </div>
            </li>
          ))}
        </ol>
      )}
    </Card>
  );
}

export default async function ProfitPage({
  searchParams,
}: {
  searchParams: Promise<{ period?: string }>;
}) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const { period: raw } = await searchParams;
  const period = parsePeriod(raw);
  const s = await getProfitSummary(userId, period);

  return (
    <PageTransition>
      <h1 className="text-xl font-semibold">Печалба</h1>
      <p className="mb-4 text-sm text-fg-muted">
        Колко печелите: оборот, себестойност на храната и кои ястия носят пари. Смята се от въведените продажби и цените в менюто.
      </p>

      <div className="mb-6 inline-flex rounded-full border border-border bg-card p-1" role="tablist">
        {TABS.map((t) => (
          <Link
            key={t.key}
            href={`/profit?period=${t.key}`}
            role="tab"
            aria-selected={period === t.key}
            className={`inline-flex min-h-11 items-center rounded-full px-5 text-base font-medium transition-colors ${
              period === t.key ? "bg-terracotta text-white" : "text-fg-muted hover:text-fg"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>

      <ProfitTiles
        revenue={s.revenue}
        foodCost={s.foodCost}
        grossProfit={s.grossProfit}
        marginPct={s.marginPct}
        currency={s.currency}
      />

      <div className="mt-6">
        <Card>
          <h2 className="text-base font-semibold text-fg mb-3">Оборот и себестойност по дни</h2>
          <ProfitChart data={s.daily} currency={s.currency} />
        </Card>
      </div>

      <div className="mt-6 grid grid-cols-1 lg:grid-cols-2 gap-4">
        <DishList title="Топ 5 по печалба" dishes={s.topByProfit} currency={s.currency} />
        <DishList title="5 с най-нисък марж" dishes={s.lowestMargin} currency={s.currency} />
      </div>
    </PageTransition>
  );
}
