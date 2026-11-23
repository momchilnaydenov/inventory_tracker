"use client";

import { useState } from "react";
import { PdfDownloadButton } from "@/components/PurchaseOrderPdf";
import { Card, Input, Select, PrimaryButton, SecondaryButton } from "@/components/ui";
import { unitLabel, ingredientName, formatIngredientQty } from "@/lib/labels";
import { riskColor, formatDaysLeft, type RiskLevel } from "@/lib/stock";
import { useTranslation } from "@/lib/i18n/context";
import { localizeRisk } from "@/lib/i18n/localize";

type SupplierGroup = {
  distributor: {
    id: string;
    name: string;
    contactName: string | null;
    phone: string | null;
    email: string | null;
  } | null;
  items: {
    ingredientId: string;
    name: string;
    unit: string;
    currentQuantity: number;
    parLevel: number;
    suggestedQty: number;
    risk: RiskLevel;
    daysLeft: number | null;
    lastPrice: number;
  }[];
};

type IngredientOption = {
  id: string;
  name: string;
  unit: string;
  currentQuantity: number;
  parLevel: number;
  risk: RiskLevel;
  daysLeft: number | null;
  suggestedQty: number;
  costPerUnit: number;
  distributors: {
    distributorId: string;
    lastPrice: number | null;
  }[];
};

type DistributorOption = {
  id: string;
  name: string;
  contactName: string | null;
  phone: string | null;
  email: string | null;
};

export function SmartOrderClient({
  groups: initialGroups,
  businessName,
  allIngredients = [],
  allDistributors = [],
  initialFocusIngredientId,
}: {
  groups: SupplierGroup[];
  businessName: string;
  allIngredients?: IngredientOption[];
  allDistributors?: DistributorOption[];
  initialFocusIngredientId?: string;
}) {
  const { t, locale } = useTranslation();
  const [groups, setGroups] = useState<SupplierGroup[]>(initialGroups);

  const [quantities, setQuantities] = useState<Record<string, number>>(() => {
    const initial: Record<string, number> = {};
    initialGroups.forEach((g) => {
      g.items.forEach((item) => {
        initial[item.ingredientId] = item.suggestedQty;
      });
    });
    return initial;
  });

  const [copiedSupplierId, setCopiedSupplierId] = useState<string | null>(null);
  const [selectedIngredientToAdd, setSelectedIngredientToAdd] = useState<Record<string, string>>({});

  function handleQtyChange(ingId: string, value: string) {
    const val = parseFloat(value) || 0;
    setQuantities((prev) => ({ ...prev, [ingId]: val }));
  }

  function handleAddItemToGroup(supplierKey: string, ingredientId: string) {
    if (!ingredientId) return;

    const ing = allIngredients.find((i) => i.id === ingredientId);
    if (!ing) return;

    setGroups((prevGroups) => {
      return prevGroups.map((g) => {
        const currentSupplierKey = g.distributor ? g.distributor.id : "unassigned";
        if (currentSupplierKey !== supplierKey) return g;

        // Check if item already exists in group
        if (g.items.some((i) => i.ingredientId === ingredientId)) return g;

        const link = ing.distributors.find(
          (d) => d.distributorId === (g.distributor ? g.distributor.id : "")
        );
        const lastPrice = link?.lastPrice ?? ing.costPerUnit ?? 0;
        const suggested = ing.suggestedQty || Math.max(1, ing.parLevel - ing.currentQuantity) || 1;

        return {
          ...g,
          items: [
            ...g.items,
            {
              ingredientId: ing.id,
              name: ing.name,
              unit: ing.unit,
              currentQuantity: ing.currentQuantity,
              parLevel: ing.parLevel,
              suggestedQty: suggested,
              risk: ing.risk,
              daysLeft: ing.daysLeft,
              lastPrice,
            },
          ],
        };
      });
    });

    setQuantities((prev) => ({
      ...prev,
      [ingredientId]: prev[ingredientId] ?? (ing.suggestedQty || Math.max(1, ing.parLevel - ing.currentQuantity) || 1),
    }));

    setSelectedIngredientToAdd((prev) => ({ ...prev, [supplierKey]: "" }));
  }

  function generateOrderText(group: SupplierGroup) {
    const supplierName = group.distributor ? group.distributor.name : t("order_unassigned");
    const dateStr = new Date().toLocaleDateString(locale === "bg" ? "bg-BG" : "en-US");
    const activeItems = group.items.filter((item) => (quantities[item.ingredientId] ?? item.suggestedQty) > 0);

    let text = `${locale === "bg" ? "До" : "To"}: ${supplierName}\n`;
    text += `${locale === "bg" ? "Относно" : "Re"}: ${locale === "bg" ? "Поръчка за" : "Purchase order for"} ${businessName} (${dateStr})\n\n`;
    text += `${locale === "bg" ? "Здравейте,\n\nМоля да изпратите следните продукти:" : "Hello,\n\nPlease send the following items:"}\n\n`;

    activeItems.forEach((item) => {
      const qty = quantities[item.ingredientId] ?? item.suggestedQty;
      text += `• ${ingredientName(item.name, locale)} — ${formatIngredientQty(qty, item.unit, locale)}\n`;
    });

    text += `\n${locale === "bg" ? "Моля потвърдете получаването на поръчката.\n\nС уважение," : "Please confirm receipt of this order.\n\nBest regards,"}\n${businessName}`;
    return text;
  }

  function handleCopy(group: SupplierGroup, supplierId: string) {
    const text = generateOrderText(group);
    navigator.clipboard.writeText(text);
    setCopiedSupplierId(supplierId);
    setTimeout(() => setCopiedSupplierId(null), 2500);
  }

  return (
    <div className="flex flex-col gap-6">
      {groups.length === 0 ? (
        <Card className="py-12 text-center">
          <p className="text-4xl">🎉</p>
          <h2 className="mt-3 text-base font-semibold">{t("order_all_good")}</h2>
          <p className="mt-1 text-xs text-fg-muted max-w-sm mx-auto">
            {t("order_all_good_desc")}
          </p>
        </Card>
      ) : (
        groups.map((group, idx) => {
          const supplierId = group.distributor?.id ?? `unassigned-${idx}`;
          const supplierName = group.distributor ? group.distributor.name : t("order_unassigned");

          const activeItems = group.items.filter(
            (item) => (quantities[item.ingredientId] ?? item.suggestedQty) > 0
          );

          const groupTotal = activeItems.reduce((sum, item) => {
            const qty = quantities[item.ingredientId] ?? item.suggestedQty;
            return sum + qty * item.lastPrice;
          }, 0);

          const dateStr = new Date().toLocaleDateString(locale === "bg" ? "bg-BG" : "en-US");
          const pdfItems = activeItems.map((item) => ({
            name: ingredientName(item.name, locale),
            quantity: quantities[item.ingredientId] ?? item.suggestedQty,
            unit: unitLabel(item.unit, locale),
            price: item.lastPrice,
          }));

          const mailtoSubject = encodeURIComponent(`${t("nav_order")} ${dateStr} - ${businessName}`);
          const mailtoBody = encodeURIComponent(generateOrderText(group));
          const mailtoUrl = group.distributor?.email
            ? `mailto:${group.distributor.email}?subject=${mailtoSubject}&body=${mailtoBody}`
            : `mailto:?subject=${mailtoSubject}&body=${mailtoBody}`;

          const viberText = encodeURIComponent(generateOrderText(group));
          const viberUrl = group.distributor?.phone
            ? `viber://chat?number=${group.distributor.phone.replace(/[^0-9+]/g, "")}`
            : `viber://forward?text=${viberText}`;

          const existingIngIds = new Set(group.items.map((i) => i.ingredientId));
          const addableIngredients = allIngredients.filter((i) => !existingIngIds.has(i.id));

          return (
            <Card key={supplierId} className="border-terracotta/20">
              <div className="flex flex-wrap items-start justify-between gap-2 pb-4 border-b border-border/80">
                <div>
                  <h3 className="text-lg font-bold text-fg">{supplierName}</h3>
                  {group.distributor && (
                    <div className="mt-0.5 flex flex-wrap gap-3 text-xs text-fg-muted">
                      {group.distributor.contactName && <span>{t("order_contact")}: {group.distributor.contactName}</span>}
                      {group.distributor.phone && <span>{t("order_tel")}: {group.distributor.phone}</span>}
                      {group.distributor.email && <span>Email: {group.distributor.email}</span>}
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-xs text-fg-muted">{t("order_estimated")}:</span>
                  <p className="text-lg font-bold text-terracotta tabular-nums">
                    {groupTotal > 0 ? `${groupTotal.toFixed(2)} ${locale === "bg" ? "лв" : "$"}` : "-"}
                  </p>
                </div>
              </div>

              {/* Items List */}
              <div className="mt-4 flex flex-col gap-3">
                {group.items.map((item) => {
                  const qty = quantities[item.ingredientId] ?? item.suggestedQty;
                  const risk = item.risk;
                  const lineTotal = qty * item.lastPrice;
                  const isHighlighted = item.ingredientId === initialFocusIngredientId;

                  return (
                    <div
                      key={item.ingredientId}
                      className={`flex flex-wrap sm:flex-nowrap items-center justify-between gap-2 rounded-xl border px-3 py-2 text-sm transition-all ${
                        isHighlighted
                          ? "bg-terracotta/10 border-terracotta ring-1 ring-terracotta/50"
                          : "bg-card-alt border-border"
                      }`}
                    >
                      <div className="flex items-center gap-2 flex-1 min-w-[180px]">
                        <span className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-medium ${riskColor(risk)}`}>
                          {localizeRisk(risk, locale)} · {formatDaysLeft(item.daysLeft)}
                        </span>
                        <div>
                          <p className="font-medium text-fg">{ingredientName(item.name, locale)}</p>
                          <p className="text-xs text-fg-muted">
                            {t("dash_available")}: {item.currentQuantity} {unitLabel(item.unit, locale)} · Par: {item.parLevel} {unitLabel(item.unit, locale)}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-3">
                        <div className="flex items-center gap-1">
                          <Input
                            type="number"
                            step="0.1"
                            value={qty}
                            onChange={(e) => handleQtyChange(item.ingredientId, e.target.value)}
                            className="w-20 py-1 px-2 text-sm text-center font-semibold"
                          />
                          <span className="text-xs text-fg-muted w-8">{unitLabel(item.unit, locale)}</span>
                        </div>

                        {item.lastPrice > 0 && (
                          <span className="text-xs font-semibold tabular-nums text-fg w-20 text-right">
                            {lineTotal.toFixed(2)} {locale === "bg" ? "лв" : "$"}
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Add item to order */}
              {addableIngredients.length > 0 && (
                <div className="mt-3 flex items-center gap-2 pt-2 border-t border-dashed border-border/60">
                  <Select
                    value={selectedIngredientToAdd[supplierId] || ""}
                    onChange={(e) =>
                      setSelectedIngredientToAdd((prev) => ({ ...prev, [supplierId]: e.target.value }))
                    }
                    className="flex-1 text-xs py-1.5"
                  >
                    <option value="">{t("order_add_item")}</option>
                    {addableIngredients.map((i) => (
                      <option key={i.id} value={i.id}>
                        {ingredientName(i.name, locale)} ({i.currentQuantity} {unitLabel(i.unit, locale)})
                      </option>
                    ))}
                  </Select>
                  <PrimaryButton
                    type="button"
                    onClick={() => handleAddItemToGroup(supplierId, selectedIngredientToAdd[supplierId])}
                    disabled={!selectedIngredientToAdd[supplierId]}
                    className="text-xs py-1.5 px-3 shrink-0"
                  >
                    + Добави
                  </PrimaryButton>
                </div>
              )}

              {/* Action Toolbar */}
              <div className="mt-5 pt-3 border-t border-border/60 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap gap-2">
                  <a href={mailtoUrl} target="_blank" rel="noopener noreferrer">
                    <SecondaryButton type="button" className="text-xs py-1.5 px-3">
                      {t("order_email_btn")}
                    </SecondaryButton>
                  </a>

                  <a href={viberUrl} target="_blank" rel="noopener noreferrer">
                    <SecondaryButton type="button" className="text-xs py-1.5 px-3">
                      {t("order_viber_btn")}
                    </SecondaryButton>
                  </a>

                  <SecondaryButton
                    type="button"
                    onClick={() => handleCopy(group, supplierId)}
                    className="text-xs py-1.5 px-3"
                  >
                    {copiedSupplierId === supplierId ? t("order_copied") : t("order_copy_btn")}
                  </SecondaryButton>

                  <PdfDownloadButton
                    supplierName={supplierName}
                    date={dateStr}
                    items={pdfItems}
                    businessName={businessName}
                  />
                </div>
              </div>
            </Card>
          );
        })
      )}
    </div>
  );
}
