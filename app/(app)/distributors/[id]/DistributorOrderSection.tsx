"use client";

import { useState } from "react";
import Link from "next/link";
import { QuickOrderModal } from "@/components/QuickOrderModal";
import { PrimaryButton } from "@/components/ui";
import { unitLabel } from "@/lib/labels";
import { useTranslation } from "@/lib/i18n/context";

type SuppliedItem = {
  ingredientId: string;
  lastPrice: number | null;
  ingredient: {
    id: string;
    name: string;
    unit: string;
    currentQuantity: number;
    parLevel: number;
    costPerUnit: number;
  };
};

type DistributorData = {
  id: string;
  name: string;
  contactName: string | null;
  phone: string | null;
  email: string | null;
};

export function DistributorOrderSection({
  distributor,
  suppliedItems,
  businessName,
}: {
  distributor: DistributorData;
  suppliedItems: SuppliedItem[];
  businessName: string;
}) {
  const { locale } = useTranslation();
  const [selectedItem, setSelectedItem] = useState<SuppliedItem | null>(null);

  return (
    <div className="mt-4">
      {/* Header action bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-terracotta/30 bg-terracotta/5 p-4">
        <div>
          <p className="font-semibold text-fg">Поръчки към {distributor.name}</p>
          <p className="text-xs text-fg-muted">
            Генериране на поръчка за доставка по имейл, Viber, PDF или копиране
          </p>
        </div>
        <Link href={`/orders/purchase?distributorId=${distributor.id}`}>
          <PrimaryButton type="button" className="text-xs py-2 px-4 shadow-sm">
            🛒 Отвори в Умно Закупуване
          </PrimaryButton>
        </Link>
      </div>

      {/* Supplied Ingredients List */}
      {suppliedItems.length > 0 && (
        <div className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-sm font-semibold text-fg">Доставяни съставки ({suppliedItems.length})</h2>
          </div>
          <ul className="divide-y divide-border/60">
            {suppliedItems.map((di) => (
              <li key={di.ingredientId} className="flex items-center justify-between py-2.5 text-sm">
                <div>
                  <Link href={`/ingredients/${di.ingredientId}`} className="font-medium hover:text-terracotta text-fg">
                    {di.ingredient.name}
                  </Link>
                  <p className="text-xs text-fg-muted">
                    Налично: {di.ingredient.currentQuantity} {unitLabel(di.ingredient.unit, locale)} · Par: {di.ingredient.parLevel} {unitLabel(di.ingredient.unit, locale)}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  {di.lastPrice != null && (
                    <span className="text-xs font-semibold tabular-nums text-fg-muted">
                      {di.lastPrice.toFixed(2)} {locale === "bg" ? "лв" : "$"}/{unitLabel(di.ingredient.unit, locale)}
                    </span>
                  )}

                  <PrimaryButton
                    type="button"
                    onClick={() => setSelectedItem(di)}
                    className="text-xs py-1.5 px-3 bg-terracotta text-white hover:bg-terracotta-dark"
                  >
                    🛒 Поръчай
                  </PrimaryButton>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {selectedItem && (
        <QuickOrderModal
          isOpen={!!selectedItem}
          onClose={() => setSelectedItem(null)}
          ingredient={selectedItem.ingredient}
          distributor={distributor}
          lastPrice={selectedItem.lastPrice}
          businessName={businessName}
        />
      )}
    </div>
  );
}
