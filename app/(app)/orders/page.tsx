import { guardArea } from "@/lib/guard";
import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { QuickEntryGrid } from "./QuickEntryGrid";

export default async function OrdersPage() {
  await guardArea("sales");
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
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Продажби</h1>
        <p className="text-sm text-fg-muted">
          Докоснете ястие при всяка продажба — записва се 1 порция. От продажбите се смятат печалбата, прогнозата и разходът от склада.
        </p>
      </div>

      {recipes.length === 0 ? (
        <div className="rounded-2xl border border-border bg-card px-5 py-10 text-center text-base text-fg-muted">
          Няма рецепти.{" "}
          <Link href="/recipes/new" className="text-terracotta font-medium">Добави рецепта</Link>
        </div>
      ) : (
        <div>
          <h2 className="mb-3 text-base font-semibold">
            Отчети продажба
          </h2>
          <QuickEntryGrid recipes={recipes} />
        </div>
      )}

      {recentOrders.length > 0 && (
        <div>
          <h2 className="mb-3 text-base font-semibold">
            Последни продажби
          </h2>
          <ul className="flex flex-col gap-3">
            {recentOrders.map((o) => (
              <li
                key={o.id}
                className="flex items-center justify-between rounded-2xl border border-border bg-card min-h-14 px-4 py-3 shadow-sm"
              >
                <div>
                  <p className="text-base font-medium">{o.recipe.name}</p>
                  <p className="text-sm text-fg-muted">
                    {o.date.toLocaleString("bg-BG", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-base tabular-nums font-medium">×{o.quantitySold}</p>
                  <p className="text-sm text-fg-muted">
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
