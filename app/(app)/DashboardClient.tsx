"use client";

import Link from "next/link";
import { useTranslation } from "@/lib/i18n/context";
import {
  ingredientName,
  formatIngredientQty,
  categoryLabel,
} from "@/lib/labels";
import { riskColor, formatDaysLeft } from "@/lib/stock";
import { localizeRisk } from "@/lib/i18n/localize";

type DashboardRiskItem = {
  ing: {
    id: string;
    name: string;
    currentQuantity: number;
    unit: string;
    category: string;
  };
  risk: "red" | "yellow" | "green" | "grey";
  suggested: number;
  daysLeft: number | null;
};

export function DashboardClient({
  suppliersTodayCount,
  atRiskCount,
  potentialWasteCount,
  riskSorted,
}: {
  suppliersTodayCount: number;
  atRiskCount: number;
  potentialWasteCount: number;
  riskSorted: DashboardRiskItem[];
}) {
  const { t, locale } = useTranslation();

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">{t("dash_title")}</h1>
          <p className="text-xs text-fg-muted">{t("dash_subtitle")}</p>
        </div>
        <Link
          href="/orders/purchase"
          className="rounded-full bg-terracotta px-3.5 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-terracotta-dark transition-all"
        >
          {t("dash_make_order")}
        </Link>
      </div>

      {/* Metric Tiles */}
      <div className="mt-4 grid grid-cols-3 gap-3">
        <Link
          href="/distributors"
          className="rounded-2xl border border-border bg-card p-4 shadow-sm hover:border-terracotta/40 transition-all"
        >
          <p className="text-2xl font-bold text-terracotta">{suppliersTodayCount}</p>
          <p className="mt-1 text-xs text-fg-muted leading-tight">{t("dash_suppliers_today")}</p>
        </Link>
        <Link
          href="/stock?tab=risk"
          className="rounded-2xl border border-border bg-card p-4 shadow-sm hover:border-brick/40 transition-all"
        >
          <p className="text-2xl font-bold text-brick">{atRiskCount}</p>
          <p className="mt-1 text-xs text-fg-muted leading-tight">{t("dash_risk_ingredients")}</p>
        </Link>
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <p className="text-2xl font-bold text-amber">{potentialWasteCount}</p>
          <p className="mt-1 text-xs text-fg-muted leading-tight">{t("dash_overstock")}</p>
        </div>
      </div>

      {/* Quick Action Shortcuts */}
      <div className="mt-5 grid grid-cols-2 sm:grid-cols-4 gap-2">
        <Link
          href="/invoices/new"
          className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card-alt p-2.5 text-xs font-semibold text-fg hover:bg-card transition-all"
        >
          <span>🧾</span>
          <span>{t("dash_invoice_in")}</span>
        </Link>
        <Link
          href="/stock/waste"
          className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card-alt p-2.5 text-xs font-semibold text-fg hover:bg-card transition-all"
        >
          <span>🗑️</span>
          <span>{t("dash_log_waste")}</span>
        </Link>
        <Link
          href="/recipes"
          className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card-alt p-2.5 text-xs font-semibold text-fg hover:bg-card transition-all"
        >
          <span>👨‍🍳</span>
          <span>{t("dash_recipes")}</span>
        </Link>
        <Link
          href="/orders"
          className="flex items-center justify-center gap-1.5 rounded-xl border border-border bg-card-alt p-2.5 text-xs font-semibold text-fg hover:bg-card transition-all"
        >
          <span>🍽️</span>
          <span>{t("dash_sales")}</span>
        </Link>
        {[
          { href: "/forecast", icon: "📈", label: "Прогноза" },
          { href: "/payroll", icon: "👥", label: "Заплати" },
          { href: "/profit", icon: "💶", label: "Печалба" },
          { href: "/invoices/scan", icon: "📷", label: "Сканирай фактура" },
        ].map((l) => (
          <Link
            key={l.href}
            href={l.href}
            className="flex min-h-11 items-center justify-center gap-1.5 rounded-xl border border-border bg-card-alt p-2.5 text-xs font-semibold text-fg hover:bg-card transition-all"
          >
            <span>{l.icon}</span>
            <span>{l.label}</span>
          </Link>
        ))}
      </div>

      {/* Risk List */}
      <div className="mt-6">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-fg-muted">
            {t("dash_risk_ingredients")} ({atRiskCount})
          </h2>
          <Link href="/stock?tab=risk" className="text-sm font-medium text-terracotta hover:underline">
            {t("dash_all_stock")}
          </Link>
        </div>

        {riskSorted.length === 0 ? (
          <div className="mt-3 rounded-2xl border border-border bg-card px-5 py-8 text-center text-sm text-fg-muted">
            {t("dash_no_risk")}
          </div>
        ) : (
          <ul className="mt-3 flex flex-col gap-2">
            {riskSorted.map(({ ing, risk, suggested, daysLeft }) => (
              <li key={ing.id}>
                <Link
                  href={`/ingredients/${ing.id}`}
                  className="flex items-center justify-between rounded-2xl border border-border bg-card px-4 py-3 shadow-sm hover:bg-card-alt/80 transition-all"
                >
                  <div className="min-w-0">
                    <p className="truncate font-medium">{ingredientName(ing.name, locale)}</p>
                    <p className="text-xs text-fg-muted mt-0.5">
                      {t("dash_available")}: {formatIngredientQty(ing.currentQuantity, ing.unit, locale)}
                      {suggested > 0 &&
                        ` · ${t("dash_order_qty")} ${formatIngredientQty(suggested, ing.unit, locale)}`}
                    </p>
                  </div>
                  <span
                    className={`ml-3 shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${riskColor(
                      risk
                    )}`}
                  >
                    {localizeRisk(risk, locale)} · {formatDaysLeft(daysLeft)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
