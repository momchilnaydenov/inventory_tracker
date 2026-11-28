import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { PageTransition } from "@/components/PageTransition";
import { Card, Input, Label, PrimaryButton, SecondaryButton, Select, Textarea } from "@/components/ui";
import { unitLabel } from "@/lib/labels";
import { logWasteAction } from "./actions";

export default async function WastePage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const ingredients = await db.ingredient.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    select: { id: true, name: true, unit: true, currentQuantity: true },
  });

  return (
    <PageTransition>
      <div className="mb-4">
        <h1 className="text-xl font-semibold">Отчитане на Брак (Физзагуби)</h1>
        <p className="text-xs text-fg-muted">Бързо отписване на развалени или повредени продукти</p>
      </div>

      <Card>
        <form action={logWasteAction} className="flex flex-col gap-4">
          <div>
            <Label>Изберете съставка *</Label>
            <Select name="ingredientId" required defaultValue={ingredients[0]?.id ?? ""}>
              {ingredients.map((ing) => (
                <option key={ing.id} value={ing.id}>
                  {ing.name} (Налично: {ing.currentQuantity} {unitLabel(ing.unit)})
                </option>
              ))}
            </Select>
          </div>

          <div>
            <Label>Бракувано количество *</Label>
            <Input
              name="quantity"
              type="number"
              step="0.001"
              required
              placeholder="напр. 1.5"
            />
          </div>

          <div>
            <Label>Причина / Бележки</Label>
            <Textarea
              name="notes"
              placeholder="напр. Изтекъл срок на годност, развалено при съхранение"
              rows={3}
            />
          </div>

          <div className="flex gap-3 mt-2">
            <PrimaryButton type="submit">Отпиши от наличността</PrimaryButton>
            <Link href="/stock">
              <SecondaryButton type="button">Отказ</SecondaryButton>
            </Link>
          </div>
        </form>
      </Card>
    </PageTransition>
  );
}
