import { redirect } from "next/navigation";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { riskColor, riskLabel, formatDaysLeft } from "@/lib/stock";
import { getStockStatsMap } from "@/lib/stock-server";
import { categoryLabel, unitLabel, formatIngredientQty } from "@/lib/labels";

import { PageTransition } from "@/components/PageTransition";
import { submitStockCounts } from "./actions";
import { StockCountForm } from "./StockCountForm";

export default async function StockPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; saved?: string }>;
}) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const { tab, saved } = await searchParams;
  const riskOnly = tab === "risk";

  const ingredients = await db.ingredient.findMany({
    where: { userId, isActive: true },
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });

  const statsMap = await getStockStatsMap(ingredients);
  const withRisk = ingredients.map((ing) => {
    const s = statsMap.get(ing.id)!;
    return { ing, risk: s.risk, daysLeft: s.daysLeft, lastCountedAt: s.lastCountedAt };
  });

  const displayed = riskOnly
    ? withRisk.filter((r) => r.risk === "red" || r.risk === "yellow")
    : withRisk;

  // Group by category
  const byCategory = new Map<string, typeof displayed>();
  for (const item of displayed) {
    const cat = item.ing.category;
    const arr = byCategory.get(cat) ?? [];
    arr.push(item);
    byCategory.set(cat, arr);
  }

  return (
    <PageTransition>
      <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Наличности</h1>
        <Link
          href="/stock/waste"
          className="inline-flex min-h-11 items-center gap-2 rounded-full border border-brick/40 bg-brick/10 px-4 text-base font-medium text-brick hover:bg-brick hover:text-white transition-all"
        >
          <Trash2 className="h-5 w-5" /> Брак
        </Link>
      </div>

      {saved && (
        <div className="rounded-xl border border-green-200 bg-green-50 px-4 py-3 text-base text-green-700">
          Наличностите са записани.
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2">
        <Link
          href="/stock"
          className={`inline-flex min-h-11 items-center rounded-full border px-4 text-base font-medium ${
            !riskOnly ? "border-terracotta bg-terracotta text-white" : "border-border bg-card text-fg-muted"
          }`}
        >
          Всички
        </Link>
        <Link
          href="/stock?tab=risk"
          className={`inline-flex min-h-11 items-center rounded-full border px-4 text-base font-medium ${
            riskOnly ? "border-terracotta bg-terracotta text-white" : "border-border bg-card text-fg-muted"
          }`}
        >
          Само рискови
        </Link>
      </div>

      {displayed.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-5 py-10 text-center text-base text-fg-muted">
          {riskOnly ? "Няма рискови съставки. Всичко е наред!" : "Все още няма съставки."}
        </div>
      ) : (
        <StockCountForm action={submitStockCounts}>
          {[...byCategory.entries()].map(([cat, items]) => (
            <div key={cat} className="mt-6 first:mt-0">
              <h2 className="mb-3 text-base font-semibold">
                {categoryLabel(cat)}
              </h2>
              <ul className="flex flex-col gap-3">
                {items.map(({ ing, risk, daysLeft, lastCountedAt }) => (
                  <li
                    key={ing.id}
                    className="flex items-center gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-medium">{ing.name}</p>
                      <p className="flex flex-wrap items-center gap-x-2 text-sm text-fg-muted">
                        <span>{formatIngredientQty(ing.currentQuantity, ing.unit)}</span>
                        <span className={`rounded-full border px-2 py-0.5 text-xs font-medium ${riskColor(risk)}`}>
                          {riskLabel(risk)} · {formatDaysLeft(daysLeft)}
                        </span>
                      </p>

                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <input
                        type="number"
                        name={`qty_${ing.id}`}
                        placeholder="0"
                        step="0.1"
                        min="0"
                        defaultValue=""
                        className="min-h-11 w-24 rounded-xl border border-border bg-white px-3 py-2 text-base focus:outline-none focus:ring-2 focus:ring-terracotta/40"
                      />
                      <span className="text-sm text-fg-muted">{unitLabel(ing.unit)}</span>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          ))}

          <div className="mt-6 pb-4">
            <button
              type="submit"
              className="min-h-12 w-full rounded-full bg-terracotta py-3.5 text-base font-semibold text-white shadow active:bg-terracotta-dark"
            >
              Запази наличностите
            </button>
          </div>
        </StockCountForm>
      )}
      </div>
    </PageTransition>
  );
}

