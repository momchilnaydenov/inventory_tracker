import Link from "next/link";
import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { ActionForm } from "@/components/ActionForm";
import { createDistributor } from "../actions";
import { Input, Label, Select, Textarea, PrimaryButton } from "@/components/ui";
import { CATEGORY_LABELS } from "@/lib/labels";

export default async function NewDistributorPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  return (
    <div>
      <div className="flex items-center gap-3">
        <Link href="/distributors" className="inline-flex min-h-11 items-center py-2 pr-3 text-terracotta">← Назад</Link>
        <h1 className="text-xl font-semibold">Нов доставчик</h1>
      </div>

      <ActionForm action={createDistributor} className="mt-6 flex flex-col gap-5">
        <div>
          <Label>Наименование *</Label>
          <Input type="text" name="name" required autoFocus />
        </div>
        <div>
          <Label>Лице за контакт</Label>
          <Input type="text" name="contactName" />
        </div>
        <div>
          <Label>Телефон</Label>
          <Input type="tel" name="phone" />
        </div>
        <div>
          <Label>Имейл</Label>
          <Input type="email" name="email" />
        </div>
        <div>
          <Label>Вайбър</Label>
          <Input type="text" inputMode="tel" name="viber" />
        </div>
        <div>
          <Label>Категория</Label>
          <Select name="category" defaultValue="">
            <option value="">— няма —</option>
            {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Дни за доставка</Label>
          <Input type="text" name="deliveryDays" placeholder="напр. Пн, Ср, Пт" />
        </div>
        <div>
          <Label>Минимална поръчка (лв)</Label>
          <Input type="number" name="minOrderAmount" min="0" step="0.01" />
        </div>
        <div>
          <Label>Условия за плащане</Label>
          <Input type="text" name="preferredPaymentTerms" placeholder="пр. 14 дни" />
        </div>
        <div>
          <Label>Бележки</Label>
          <Textarea name="notes" rows={3} />
        </div>
        <PrimaryButton type="submit" className="w-full mt-2">Запази доставчика</PrimaryButton>
      </ActionForm>
    </div>
  );
}
