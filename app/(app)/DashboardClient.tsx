"use client";

import Link from "next/link";
import { MessageCircle, ChevronRight } from "lucide-react";
import { openAssistant } from "@/lib/assistant/events";
import { canUseArea } from "@/lib/permissions";
import { useRole } from "@/components/nav/RoleContext";
import { AnimatedNumber } from "@/components/AnimatedNumber";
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
  const role = useRole();

  return (
    <div className="space-y-6">
      <h1 className="text-xl font-semibold">{t("dash_title")}</h1>

      {/* Metric Tiles */}
      <div className="stagger grid grid-cols-3 gap-3">
        <Link
          href="/distributors"
          className="rounded-2xl border border-border bg-card p-3 shadow-sm hover:border-terracotta/40 transition-all"
        >
          <p className="text-2xl font-semibold tabular-nums text-terracotta"><AnimatedNumber value={suppliersTodayCount} from={0} /></p>
          <p className="mt-1 text-sm leading-snug text-fg-muted break-words">{t("dash_suppliers_today")}</p>
        </Link>
        <Link
          href="/stock?tab=risk"
          className="rounded-2xl border border-border bg-card p-3 shadow-sm hover:border-brick/40 transition-all"
        >
          <p className="text-2xl font-semibold tabular-nums text-brick"><AnimatedNumber value={atRiskCount} from={0} /></p>
          <p className="mt-1 text-sm leading-snug text-fg-muted break-words">{t("dash_risk_ingredients")}</p>
        </Link>
        <div className="rounded-2xl border border-border bg-card p-3 shadow-sm">
          <p className="text-2xl font-semibold tabular-nums text-amber-dark"><AnimatedNumber value={potentialWasteCount} from={0} /></p>
          <p className="mt-1 text-sm leading-snug text-fg-muted break-words">{t("dash_overstock")}</p>
        </div>
      </div>

      {canUseArea(role, "assistant") && (
      <button
        type="button"
        onClick={() => openAssistant()}
        className="flex min-h-12 w-full items-center gap-3 rounded-2xl border border-border bg-card px-4 text-left text-base font-medium shadow-sm hover:bg-card-alt transition-colors"
      >
        <MessageCircle className="h-5 w-5 text-terracotta" />
        <span className="flex-1">Попитай асистента</span>
        <ChevronRight className="h-5 w-5 text-fg-muted" />
      </button>
      )}

      {/* Risk List */}
      <section>
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2 className="text-base font-semibold">
            {t("dash_risk_ingredients")} ({atRiskCount})
          </h2>
          <Link href="/stock?tab=risk" className="inline-flex min-h-11 items-center text-sm font-medium text-terracotta hover:underline">
            {t("dash_all_stock")}
          </Link>
        </div>

        {riskSorted.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card px-5 py-8 text-center text-base text-fg-muted">
            {t("dash_no_risk")}
          </div>
        ) : (
          <ul className="stagger flex flex-col gap-3">
            {riskSorted.map(({ ing, risk, suggested, daysLeft }) => (
              <li key={ing.id}>
                <Link
                  href={`/ingredients/${ing.id}`}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm hover:bg-card-alt/80 transition-all"
                >
                  <div className="min-w-0">
                    <p className="truncate text-base font-medium">{ingredientName(ing.name, locale)}</p>
                    <p className="text-sm text-fg-muted">
                      {formatIngredientQty(ing.currentQuantity, ing.unit, locale)}
                      {suggested > 0 &&
                        ` · ${t("dash_order_qty")} ${formatIngredientQty(suggested, ing.unit, locale)}`}
                    </p>
                  </div>
                  <span
                    className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${riskColor(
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
      </section>
    </div>
  );
}
