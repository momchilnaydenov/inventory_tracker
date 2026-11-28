import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { QuickEntryGrid } from "./QuickEntryGrid";

export default async function OrdersPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const [recipes, recentOrders] = await Promise.all([
    db.recipe.findMany({
      where: { userId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, sellingPrice: true },
    }),
    db.order.findMany({
      where: { recipe: { userId } },
      orderBy: { date: "desc" },
      take: 20,
      include: { recipe: { select: { name: true, sellingPrice: true } } },
    }),
  ]);

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Продажби</h1>
        <Link href="/recipes" className="text-sm font-medium text-terracotta">
          Рецепти →
        </Link>
      </div>

      {recipes.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-border bg-card px-5 py-10 text-center text-sm text-fg-muted">
          Няма рецепти. Първо добавете{" "}
          <Link href="/recipes/new" className="text-terracotta font-medium">рецепта</Link>, за да отчитате продажби.
        </div>
      ) : (
        <div className="mt-5">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-muted">
            Отчети продажба (докосни)
          </h2>
          <QuickEntryGrid recipes={recipes} />
        </div>
      )}

      {recentOrders.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-2 text-xs font-semibold uppercase tracking-wider text-fg-muted">
            Последни продажби
          </h2>
          <ul className="flex flex-col gap-2">
            {recentOrders.map((o) => (
              <li
                key={o.id}
                className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 text-sm shadow-sm"
              >
                <div>
                  <p className="font-medium">{o.recipe.name}</p>
                  <p className="text-xs text-fg-muted">
                    {o.date.toLocaleString("bg-BG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="tabular-nums font-medium">×{o.quantitySold}</p>
                  <p className="text-xs text-fg-muted">
                    {(o.quantitySold * o.recipe.sellingPrice).toFixed(2)} лв
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
