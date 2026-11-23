"use client";

import { useState } from "react";
import Link from "next/link";
import { QuickOrderModal } from "@/components/QuickOrderModal";
import { Input, Select, PrimaryButton, SecondaryButton } from "@/components/ui";
import { unitLabel } from "@/lib/labels";
import { useTranslation } from "@/lib/i18n/context";

type LinkedDistributor = {
  distributorId: string;
  lastPrice: number | null;
  isPreferred: boolean;
  distributor: {
    id: string;
    name: string;
    contactName: string | null;
    phone: string | null;
    email: string | null;
  };
};

type AvailableDistributor = {
  id: string;
  name: string;
};

export function IngredientOrderSection({
  ingredient,
  links,
  unlinkedDistributors,
  businessName,
  linkAction,
  updatePriceAction,
  unlinkAction,
  setPreferredAction,
}: {
  ingredient: {
    id: string;
    name: string;
    unit: string;
    currentQuantity: number;
    parLevel: number;
    costPerUnit: number;
  };
  links: LinkedDistributor[];
  unlinkedDistributors: AvailableDistributor[];
  businessName: string;
  linkAction: (formData: FormData) => Promise<void>;
  updatePriceAction: (distributorId: string, formData: FormData) => Promise<void>;
  unlinkAction: (distributorId: string) => Promise<void>;
  setPreferredAction: (distributorId: string) => Promise<void>;
}) {
  const { t, locale } = useTranslation();
  const [activeOrderDistributor, setActiveOrderDistributor] = useState<LinkedDistributor | null>(null);

  const unit = unitLabel(ingredient.unit, locale);

  return (
    <div className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-semibold text-fg">Доставчици & Поръчка</h2>
        <Link
          href={`/orders/purchase?ingredientId=${ingredient.id}`}
          className="inline-flex min-h-11 items-center text-xs font-medium text-terracotta hover:underline"
        >
          Умно Закупуване →
        </Link>
      </div>

      {links.length > 0 ? (
        <ul className="mt-3 divide-y divide-border/60">
          {links.map((l) => (
            <li key={l.distributorId} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <div>
                <span className="font-semibold text-fg">{l.distributor.name}</span>
                {l.isPreferred && (
                  <span className="ml-2 rounded-full border border-sage-dark/40 bg-sage-dark/10 px-2 py-0.5 text-[11px] font-medium text-sage-dark">
                    Предпочитан
                  </span>
                )}
                {l.lastPrice != null && (
                  <span className="ml-2 text-xs text-fg-muted font-medium">
                    {l.lastPrice.toFixed(2)} {locale === "bg" ? "лв" : "$"}/{unit}
                  </span>
                )}
                <div className="mt-0.5 flex flex-wrap gap-2 text-[11px] text-fg-muted">
                  {l.distributor.phone && <span>Тел: {l.distributor.phone}</span>}
                  {l.distributor.email && <span>Email: {l.distributor.email}</span>}
                </div>
                <form
                  action={(fd) => updatePriceAction(l.distributorId, fd)}
                  className="mt-2 flex items-center gap-2"
                >
                  <Input
                    type="number"
                    name="lastPrice"
                    step="0.01"
                    min="0"
                    defaultValue={l.lastPrice ?? ""}
                    placeholder="Цена"
                    aria-label={`Цена от ${l.distributor.name}`}
                    className="w-28"
                  />
                  <SecondaryButton type="submit" className="text-xs px-3 py-1.5">
                    Запази цената
                  </SecondaryButton>
                </form>
              </div>

              <div className="flex items-center gap-2">
                <PrimaryButton
                  type="button"
                  onClick={() => setActiveOrderDistributor(l)}
                  className="text-xs py-1.5 px-3 bg-terracotta text-white hover:bg-terracotta-dark"
                >
                  🛒 Поръчай
                </PrimaryButton>

                {!l.isPreferred && (
                  <form action={() => setPreferredAction(l.distributorId)}>
                    <button
                      type="submit"
                      className="inline-flex min-h-11 items-center rounded-full border border-border bg-white px-3 text-xs font-medium text-fg hover:bg-card-alt"
                    >
                      Направи предпочитан
                    </button>
                  </form>
                )}

                <form action={() => unlinkAction(l.distributorId)}>
                  <button type="submit" className="inline-flex min-h-11 items-center text-xs text-brick hover:underline px-3">
                    Премахни
                  </button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <div className="mt-3 rounded-xl border border-dashed border-border p-4 text-center">
          <p className="text-sm text-fg-muted">Няма свързани доставчици за тази съставка.</p>
          <p className="mt-1 text-xs text-fg-muted/80">
            Свържете доставчик по-долу, за да активирате директно поръчване.
          </p>
        </div>
      )}

      {unlinkedDistributors.length > 0 && (
        <form action={linkAction} className="mt-4 pt-3 border-t border-border/60 flex gap-2">
          <Select name="distributorId" className="flex-1" defaultValue="" required>
            <option value="">— Добави нов доставчик —</option>
            {unlinkedDistributors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
          <Input type="number" name="lastPrice" placeholder="Цена" step="0.01" className="w-24" />
          <PrimaryButton type="submit" className="shrink-0 text-sm px-3 py-2">
            + Свържи
          </PrimaryButton>
        </form>
      )}

      {activeOrderDistributor && (
        <QuickOrderModal
          isOpen={!!activeOrderDistributor}
          onClose={() => setActiveOrderDistributor(null)}
          ingredient={ingredient}
          distributor={activeOrderDistributor.distributor}
          lastPrice={activeOrderDistributor.lastPrice}
          businessName={businessName}
        />
      )}
    </div>
  );
}
