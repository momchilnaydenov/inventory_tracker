import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionUserId } from "@/lib/auth";
import { ActionForm } from "@/components/ActionForm";
import { db } from "@/lib/db";
import { createIngredient } from "../actions";
import { Input, Label, Select, PrimaryButton } from "@/components/ui";
import { CATEGORY_LABELS, UNIT_LABELS } from "@/lib/labels";

export default async function NewIngredientPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const distributors = await db.distributor.findMany({ where: { userId }, orderBy: { name: "asc" }, select: { id: true, name: true } });

  return (
    <div>
      <div className="flex items-center gap-3">
        <Link href="/ingredients" className="inline-flex min-h-11 items-center py-2 pr-3 text-terracotta">← Назад</Link>
        <h1 className="text-xl font-semibold">Нова съставка</h1>
      </div>

      <ActionForm action={createIngredient} className="mt-6 flex flex-col gap-5">
        <div>
          <Label>Наименование *</Label>
          <Input type="text" name="name" required autoFocus />
        </div>

        <div>
          <Label>Единица *</Label>
          <Select name="unit" required defaultValue="">
            <option value="" disabled>— изберете —</option>
            {Object.entries(UNIT_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </div>

        <div>
          <Label>Категория *</Label>
          <Select name="category" required>
            {Object.entries(CATEGORY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </Select>
        </div>

        <div>
          <Label>Текуща наличност</Label>
          <Input type="number" name="currentQuantity" defaultValue="0" min="0" step="0.1" />
        </div>

        <div>
          <Label>Минимален запас (пар)</Label>
          <Input type="number" name="parLevel" defaultValue="0" min="0" step="0.1" />
          <p className="mt-1 text-xs text-fg-muted">Под тази стойност съставката е критична</p>
        </div>

        <div>
          <Label>Цена за единица</Label>
          <Input type="number" name="costPerUnit" defaultValue="0" min="0" step="0.01" />
        </div>

        <div>
          <Label>Дни покритие</Label>
          <Input type="number" name="coverDays" defaultValue="7" min="1" step="1" />
        </div>

        <div>
          <Label>Срок на доставка (дни)</Label>
          <Input type="number" name="leadTimeDays" defaultValue="1" min="0" step="1" />
        </div>

        <div>
          <Label>Предпочитан доставчик</Label>
          <Select name="preferredDistributorId" defaultValue="">
            <option value="">— няма —</option>
            {distributors.map((d) => (
              <option key={d.id} value={d.id}>{d.name}</option>
            ))}
          </Select>
        </div>

        <PrimaryButton type="submit" className="mt-2 w-full">
          Запази съставката
        </PrimaryButton>
      </ActionForm>
    </div>
  );
}
