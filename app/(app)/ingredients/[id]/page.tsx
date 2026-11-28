import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { riskColor, riskLabel, riskFromDaysLeft, formatDaysLeft, type RiskLevel } from "@/lib/stock";
import { getStockStatsMap } from "@/lib/stock-server";
import { ActionForm, ConfirmDeleteForm } from "@/components/ActionForm";
import { updateIngredient, deleteIngredient, adjustStock, linkDistributor, updateLinkPrice, unlinkDistributor, setPreferredDistributor } from "../actions";
import { StockChart } from "@/components/StockChart";
import { PageTransition } from "@/components/PageTransition";
import { Input, Label, Select, PrimaryButton } from "@/components/ui";
import { ingredientName, CATEGORY_LABELS, UNIT_LABELS, categoryLabel, unitLabel, MOVEMENT_REASON_LABELS, formatQtyVal, formatIngredientQty } from "@/lib/labels";
import { IngredientOrderSection } from "./IngredientOrderSection";


export default async function IngredientDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const ingredient = await db.ingredient.findFirst({ where: { id, userId } });
  if (!ingredient) notFound();

  const [movements, links, availableDistributors, user] = await Promise.all([
    db.stockMovement.findMany({
      where: { ingredientId: id },
      orderBy: { timestamp: "desc" },
      take: 20,
    }),
    db.distributorIngredient.findMany({
      where: { ingredientId: id },
      include: { distributor: true },
    }),
    db.distributor.findMany({ where: { userId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.user.findUnique({ where: { id: userId }, select: { businessName: true } }),
  ]);

  const stats = (await getStockStatsMap([ingredient])).get(id)!;
  const risk = stats.risk;
  const unit = unitLabel(ingredient.unit);

  // Reconstruct running balance after each of the last movements, walking
  // backward from the current (materialized) quantity.
  const asc = [...movements].reverse(); // oldest → newest
  const balanceAfter: number[] = new Array(asc.length);
  let running = ingredient.currentQuantity;
  for (let i = asc.length - 1; i >= 0; i--) {
    balanceAfter[i] = running;
    running -= asc[i].quantityChange;
  }
  const chartData = asc.map((m, i) => ({
    date: m.timestamp.toLocaleDateString("bg-BG", { day: "numeric", month: "short" }),
    quantity: Number(balanceAfter[i].toFixed(2)),
    // per-bar risk: balance / current avg usage, same thresholds; grey if no usage
    risk: (stats.avgDailyUsage > 0
      ? riskFromDaysLeft(balanceAfter[i] / stats.avgDailyUsage, ingredient.leadTimeDays)
      : "grey") as RiskLevel,
  }));

  const updateWithId = updateIngredient.bind(null, id);
  const deleteWithId = deleteIngredient.bind(null, id);
  const adjustWithId = adjustStock.bind(null, id);
  const linkWithId = linkDistributor.bind(null, id);
  const updatePriceAction = async (distributorId: string, formData: FormData) => {
    "use server";
    await updateLinkPrice(id, distributorId, formData);
  };

  const linkedIds = new Set(links.map((l) => l.distributorId));
  const unlinkedDistributors = availableDistributors.filter((d) => !linkedIds.has(d.id));

  return (
    <PageTransition>
      <div className="flex items-center gap-3">
        <Link href="/ingredients" className="inline-flex min-h-11 items-center py-2 pr-3 text-terracotta hover:underline text-sm font-medium">← Назад към съставите</Link>
      </div>

      {/* Header */}
      <div className="mt-4 flex items-start justify-between">
        <div>
          <h1 className="text-xl font-semibold">{ingredientName(ingredient.name, "bg")}</h1>
          <p className="text-sm text-fg-muted">{categoryLabel(ingredient.category)}</p>
        </div>
        <span className={`rounded-full border px-3 py-1 text-sm font-medium ${riskColor(risk)}`}>
          {riskLabel(risk)} · {formatDaysLeft(stats.daysLeft)}
        </span>
      </div>

      {/* Current stock */}
      <div className={`mt-4 rounded-2xl border p-5 text-center ${riskColor(risk)}`}>
        <p className="text-4xl font-bold tabular-nums">{formatQtyVal(ingredient.currentQuantity, ingredient.unit)}</p>
        <p className="mt-1 text-sm font-medium">{unit} в наличност</p>
        <p className="mt-1 text-sm font-semibold">Остават: {formatDaysLeft(stats.daysLeft)}</p>
        <p className="mt-1 text-xs opacity-80">Минимум (Пар): {formatIngredientQty(ingredient.parLevel, ingredient.unit)} · Ед. цена: {ingredient.costPerUnit.toFixed(2)} лв</p>
      </div>


      {/* Chart */}
      <div className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="mb-2 text-sm font-semibold text-fg-muted">Графика на наличността</h2>
        <StockChart data={chartData} unit={unit} />
      </div>

      {/* Adjust stock */}
      <div className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Бърза корекция на наличност</h2>
        <form action={adjustWithId} className="mt-3 flex gap-3">
          <div className="flex-1">
            <Input
              type="number"
              name="quantity"
              placeholder={`Ново количество (${unit})`}
              step="0.001"
              min="0"
              defaultValue={ingredient.currentQuantity}
              required
            />
          </div>
          <PrimaryButton type="submit">Запази</PrimaryButton>
        </form>
      </div>

      {/* Audit History Log */}
      {movements.length > 0 && (
        <div className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
          <h2 className="text-sm font-semibold text-fg-muted mb-2">Одит лог на движенията</h2>
          <ul className="divide-y divide-border/60">
            {movements.map((m) => (
              <li key={m.id} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`inline-block rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        m.reason === "invoice"
                          ? "bg-green-100 text-green-800"
                          : m.reason === "waste"
                          ? "bg-red-100 text-red-800"
                          : m.reason === "order"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-amber-100 text-amber-800"
                      }`}
                    >
                      {MOVEMENT_REASON_LABELS[m.reason] ?? m.reason}
                    </span>
                    <span className="text-xs text-fg-muted">
                      {m.timestamp.toLocaleString("bg-BG", {
                        day: "numeric",
                        month: "short",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </span>
                  </div>
                  {m.referenceId && (
                    <p className="mt-0.5 text-xs text-fg-muted/80">Инфо: {m.referenceId}</p>
                  )}
                </div>
                <span
                  className={`tabular-nums font-bold text-sm ${
                    m.quantityChange < 0 ? "text-brick" : "text-sage-dark"
                  }`}
                >
                  {m.quantityChange > 0 ? "+" : ""}
                  {m.quantityChange.toFixed(2)} {unit}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Distributors & Order Section */}
      <IngredientOrderSection
        ingredient={ingredient}
        links={links}
        unlinkedDistributors={unlinkedDistributors}
        businessName={user?.businessName ?? "Нашият Ресторант"}
        linkAction={linkWithId}
        updatePriceAction={updatePriceAction}
        unlinkAction={unlinkDistributor.bind(null, id)}
        setPreferredAction={setPreferredDistributor.bind(null, id)}
      />

      {/* Edit form */}
      <details className="mt-4 rounded-2xl border border-border bg-card shadow-sm">
        <summary className="cursor-pointer px-4 py-3 text-sm font-semibold">Настройки и редактиране</summary>
        <ActionForm action={updateWithId} className="flex flex-col gap-4 px-4 pb-4 pt-2">
          <div>
            <Label>Наименование</Label>
            <Input type="text" name="name" defaultValue={ingredient.name} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Единица</Label>
              <Select name="unit" defaultValue={ingredient.unit}>
                {Object.entries(UNIT_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </Select>
            </div>
            <div>
              <Label>Категория</Label>
              <Select name="category" defaultValue={ingredient.category}>
                {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
                  <option key={v} value={v}>{l}</option>
                ))}
              </Select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Пар (Минимум)</Label>
              <Input type="number" name="parLevel" defaultValue={ingredient.parLevel} min="0" step="0.1" />
            </div>
            <div>
              <Label>Цена за единица (лв)</Label>
              <Input type="number" name="costPerUnit" defaultValue={ingredient.costPerUnit} min="0" step="0.01" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Дни покритие</Label>
              <Input type="number" name="coverDays" defaultValue={ingredient.coverDays} min="1" step="1" />
            </div>
            <div>
              <Label>Срок на доставка (дни)</Label>
              <Input type="number" name="leadTimeDays" defaultValue={ingredient.leadTimeDays} min="0" step="1" />
            </div>
          </div>
          <PrimaryButton type="submit" className="w-full">Запази промените</PrimaryButton>
        </ActionForm>
        <div className="border-t border-border px-4 pb-4 pt-3">
          <ConfirmDeleteForm
            action={deleteWithId}
            confirmText="Сигурни ли сте, че искате да изтриете тази съставка?"
            label="Изтрий съставката"
          />
        </div>
      </details>
    </PageTransition>
  );
}

