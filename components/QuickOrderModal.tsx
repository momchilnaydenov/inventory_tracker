"use client";

import { useState } from "react";
import { PdfDownloadButton } from "./PurchaseOrderPdf";
import { Input, PrimaryButton, SecondaryButton } from "./ui";
import { useTranslation } from "@/lib/i18n/context";
import { ingredientName, unitLabel, formatIngredientQty } from "@/lib/labels";

export type QuickOrderModalProps = {
  isOpen: boolean;
  onClose: () => void;
  ingredient: {
    id: string;
    name: string;
    unit: string;
    currentQuantity: number;
    parLevel: number;
    costPerUnit?: number;
  };
  distributor: {
    id: string;
    name: string;
    contactName?: string | null;
    phone?: string | null;
    email?: string | null;
  };
  lastPrice?: number | null;
  businessName?: string;
};

export function QuickOrderModal({
  isOpen,
  onClose,
  ingredient,
  distributor,
  lastPrice,
  businessName = "Нашият Ресторант",
}: QuickOrderModalProps) {
  const { t, locale } = useTranslation();
  const defaultQty = Math.max(1, ingredient.parLevel - ingredient.currentQuantity) || 1;
  const [quantity, setQuantity] = useState<number>(defaultQty);
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const price = lastPrice ?? ingredient.costPerUnit ?? 0;
  const totalPrice = quantity * price;
  const unit = unitLabel(ingredient.unit, locale);
  const displayName = ingredientName(ingredient.name, locale);
  const dateStr = new Date().toLocaleDateString(locale === "bg" ? "bg-BG" : "en-US");

  function generateOrderText() {
    let text = `${locale === "bg" ? "До" : "To"}: ${distributor.name}\n`;
    text += `${locale === "bg" ? "Относно" : "Re"}: ${locale === "bg" ? "Поръчка за" : "Purchase order for"} ${businessName} (${dateStr})\n\n`;
    text += `${locale === "bg" ? "Здравейте,\n\nМоля да изпратите следните продукти:" : "Hello,\n\nPlease send the following items:"}\n\n`;
    text += `• ${displayName} — ${formatIngredientQty(quantity, ingredient.unit, locale)}\n`;
    text += `\n${locale === "bg" ? "Моля потвърдете получаването на поръчката.\n\nС уважение," : "Please confirm receipt of this order.\n\nBest regards,"}\n${businessName}`;
    return text;
  }

  function handleCopy() {
    navigator.clipboard.writeText(generateOrderText());
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const mailtoSubject = encodeURIComponent(`${t("order_modal_title")} - ${displayName}`);
  const mailtoBody = encodeURIComponent(generateOrderText());
  const mailtoUrl = distributor.email
    ? `mailto:${distributor.email}?subject=${mailtoSubject}&body=${mailtoBody}`
    : `mailto:?subject=${mailtoSubject}&body=${mailtoBody}`;

  const viberText = encodeURIComponent(generateOrderText());
  const viberUrl = distributor.phone
    ? `viber://chat?number=${distributor.phone.replace(/[^0-9+]/g, "")}`
    : `viber://forward?text=${viberText}`;

  const pdfItems = [
    {
      name: displayName,
      quantity,
      unit,
      price,
    },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
      <div className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-2xl animate-in fade-in zoom-in-95 duration-150">
        <div className="flex items-center justify-between pb-3 border-b border-border">
          <div>
            <h3 className="text-lg font-bold text-fg">{t("order_modal_title")}</h3>
            <p className="text-xs text-fg-muted">{distributor.name}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-fg-muted hover:bg-card-alt hover:text-fg text-lg"
          >
            ✕
          </button>
        </div>

        <div className="mt-4 flex flex-col gap-4">
          <div className="rounded-xl bg-card-alt p-3 border border-border/60">
            <p className="font-semibold text-fg">{displayName}</p>
            <p className="text-xs text-fg-muted mt-0.5">
              {t("dash_available")}: {ingredient.currentQuantity} {unit} · Par: {ingredient.parLevel} {unit}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">{t("order_qty_label")}</label>
              <Input
                type="number"
                step="0.1"
                min="0.1"
                value={quantity}
                onChange={(e) => setQuantity(parseFloat(e.target.value) || 0)}
                className="w-full"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">{t("order_unit_price")}</label>
              <div className="px-3 py-2 rounded-xl border border-border bg-card-alt/50 text-sm font-semibold tabular-nums">
                {price > 0 ? `${price.toFixed(2)} ${locale === "bg" ? "лв" : "$"}` : "-"}
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between rounded-xl border border-terracotta/20 bg-terracotta/5 p-3">
            <span className="text-sm font-medium">{t("order_total_cost")}:</span>
            <span className="text-lg font-bold text-terracotta tabular-nums">
              {totalPrice > 0 ? `${totalPrice.toFixed(2)} ${locale === "bg" ? "лв" : "$"}` : "-"}
            </span>
          </div>

          {/* Quick Actions */}
          <div className="flex flex-col gap-2 pt-2 border-t border-border/60">
            <div className="grid grid-cols-2 gap-2">
              <a href={mailtoUrl} target="_blank" rel="noopener noreferrer" className="w-full">
                <SecondaryButton type="button" className="w-full text-xs py-2">
                  {t("order_email_btn")}
                </SecondaryButton>
              </a>
              <a href={viberUrl} target="_blank" rel="noopener noreferrer" className="w-full">
                <SecondaryButton type="button" className="w-full text-xs py-2">
                  {t("order_viber_btn")}
                </SecondaryButton>
              </a>
            </div>

            <div className="grid grid-cols-2 gap-2">
              <SecondaryButton type="button" onClick={handleCopy} className="w-full text-xs py-2">
                {copied ? t("order_copied") : t("order_copy_btn")}
              </SecondaryButton>
              <PdfDownloadButton
                supplierName={distributor.name}
                date={dateStr}
                items={pdfItems}
                businessName={businessName}
              />
            </div>
          </div>
        </div>

        <div className="mt-5 pt-3 border-t border-border/80 text-right">
          <PrimaryButton type="button" onClick={onClose} className="text-xs py-2 px-4">
            {t("order_close")}
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}
