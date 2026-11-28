import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { ActionForm, ConfirmDeleteForm } from "@/components/ActionForm";
import { updateDistributor, deleteDistributor } from "../actions";
import { Input, Label, Select, Textarea, PrimaryButton } from "@/components/ui";
import { unitLabel, CATEGORY_LABELS } from "@/lib/labels";
import { DistributorOrderSection } from "./DistributorOrderSection";

export default async function DistributorDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const [distributor, user] = await Promise.all([
    db.distributor.findFirst({
      where: { id, userId },
      include: {
        ingredientsSupplied: { include: { ingredient: true } },
        _count: { select: { invoices: true } },
      },
    }),
    db.user.findUnique({ where: { id: userId }, select: { businessName: true } }),
  ]);

  if (!distributor) notFound();

  const updateWithId = updateDistributor.bind(null, id);
  const deleteWithId = deleteDistributor.bind(null, id);

  return (
    <div>
      <div className="flex items-center gap-3">
        <Link href="/distributors" className="inline-flex min-h-11 items-center py-2 pr-3 text-terracotta">← Назад</Link>
        <h1 className="text-xl font-semibold">{distributor.name}</h1>
      </div>

      <DistributorOrderSection
        distributor={{
          id: distributor.id,
          name: distributor.name,
          contactName: distributor.contactName,
          phone: distributor.phone,
          email: distributor.email,
        }}
        suppliedItems={distributor.ingredientsSupplied}
        businessName={user?.businessName ?? "Нашият Ресторант"}
      />

      <ActionForm action={updateWithId} className="mt-6 flex flex-col gap-5 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-base font-semibold">Редактирай</h2>
        <div>
          <Label>Наименование *</Label>
          <Input type="text" name="name" defaultValue={distributor.name} required />
        </div>
        <div>
          <Label>Лице за контакт</Label>
          <Input type="text" name="contactName" defaultValue={distributor.contactName ?? ""} />
        </div>
        <div>
          <Label>Телефон</Label>
          <Input type="tel" name="phone" defaultValue={distributor.phone ?? ""} />
        </div>
        <div>
          <Label>Имейл</Label>
          <Input type="email" name="email" defaultValue={distributor.email ?? ""} />
        </div>
        <div>
          <Label>Вайбър</Label>
          <Input type="text" inputMode="tel" name="viber" defaultValue={distributor.viber ?? ""} />
        </div>
        <div>
          <Label>Категория</Label>
          <Select name="category" defaultValue={distributor.category ?? ""}>
            <option value="">— няма —</option>
            {Object.entries(CATEGORY_LABELS).map(([v, l]) => (
              <option key={v} value={v}>{l}</option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Дни за доставка</Label>
          <Input type="text" name="deliveryDays" placeholder="напр. Пн, Ср, Пт" defaultValue={distributor.deliveryDays ?? ""} />
        </div>
        <div>
          <Label>Минимална поръчка (лв)</Label>
          <Input type="number" name="minOrderAmount" min="0" step="0.01" defaultValue={distributor.minOrderAmount ?? ""} />
        </div>
        <div>
          <Label>Условия за плащане</Label>
          <Input type="text" name="preferredPaymentTerms" defaultValue={distributor.preferredPaymentTerms ?? ""} />
        </div>
        <div>
          <Label>Бележки</Label>
          <Textarea name="notes" rows={3} defaultValue={distributor.notes ?? ""} />
        </div>
        <PrimaryButton type="submit" className="w-full">Запази</PrimaryButton>
      </ActionForm>

      <div className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <ConfirmDeleteForm
          action={deleteWithId}
          confirmText="Сигурни ли сте, че искате да изтриете този доставчик?"
          label="Изтрий доставчика"
        />
      </div>
    </div>
  );
}
