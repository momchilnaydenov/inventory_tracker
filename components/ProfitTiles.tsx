import { formatMoney } from "@/lib/profit";

export function ProfitTiles({
  revenue,
  foodCost,
  grossProfit,
  marginPct,
  currency,
}: {
  revenue: number;
  foodCost: number;
  grossProfit: number;
  marginPct: number;
  currency: string;
}) {
  const tiles = [
    { label: "Оборот", value: formatMoney(revenue, currency), sub: null, accent: "text-terracotta" },
    { label: "Себестойност на храната", value: formatMoney(foodCost, currency), sub: null, accent: "text-fg" },
    {
      label: "Брутна печалба",
      value: formatMoney(grossProfit, currency),
      sub: `${marginPct.toFixed(1)}% марж`,
      accent: grossProfit >= 0 ? "text-sage-dark" : "text-brick-dark",
    },
  ];
  return (
    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
      {tiles.map((t) => (
        <div key={t.label} className="rounded-2xl bg-card border border-border p-5 shadow-sm">
          <p className="text-sm text-fg-muted">{t.label}</p>
          <p className={`mt-2 text-2xl sm:text-3xl font-semibold tracking-tight tabular-nums ${t.accent}`}>
            {t.value}
          </p>
          {t.sub && <p className={`mt-1 text-sm font-medium ${t.accent}`}>{t.sub}</p>}
        </div>
      ))}
    </div>
  );
}
