"use client";

import { useState } from "react";
import Link from "next/link";
import { ShoppingCart } from "lucide-react";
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
    <div className="mt-6">
      {/* Header action bar */}
      <Link href={`/orders/purchase?distributorId=${distributor.id}`} className="block">
        <PrimaryButton type="button" className="w-full gap-2">
          <ShoppingCart className="h-5 w-5" /> Поръчай от доставчика
        </PrimaryButton>
      </Link>

      {/* Supplied Ingredients List */}
      {suppliedItems.length > 0 && (
        <div className="mt-6 rounded-2xl border border-border bg-card p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-base font-semibold text-fg">Съставки ({suppliedItems.length})</h2>
          </div>
          <ul className="divide-y divide-border/60">
            {suppliedItems.map((di) => (
              <li key={di.ingredientId} className="flex items-center justify-between gap-3 py-3 text-base">
                <div>
                  <Link href={`/ingredients/${di.ingredientId}`} className="font-medium hover:text-terracotta text-fg">
                    {di.ingredient.name}
                  </Link>
                  <p className="text-sm text-fg-muted">
                    {di.ingredient.currentQuantity} {unitLabel(di.ingredient.unit, locale)}
                    {di.lastPrice != null && ` · ${di.lastPrice.toFixed(2)} ${locale === "bg" ? "лв" : "$"}`}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <PrimaryButton
                    type="button"
                    onClick={() => setSelectedItem(di)}
                    className="gap-2 px-4 text-base bg-terracotta text-white hover:bg-terracotta-dark"
                  >
                    <ShoppingCart className="h-4 w-4" /> Поръчай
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
