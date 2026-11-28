"use client";

import { useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";
import { Card, Input } from "@/components/ui";
import {
  ingredientName,
  categoryLabel,
  formatIngredientQty,
} from "@/lib/labels";
import { riskColor, formatDaysLeft, type RiskLevel } from "@/lib/stock";
import { localizeRisk } from "@/lib/i18n/localize";

type IngredientItem = {
  id: string;
  name: string;
  unit: string;
  category: string;
  currentQuantity: number;
  parLevel: number;
  costPerUnit: number;
  risk: RiskLevel;
  daysLeft: number | null;
};

export function IngredientsClient({ ingredients }: { ingredients: IngredientItem[] }) {
  const { t, locale } = useTranslation();
  const [search, setSearch] = useState("");
  const [selectedCat, setSelectedCat] = useState<string>("all");

  const filtered = ingredients.filter((ing) => {
    const localizedName = ingredientName(ing.name, locale).toLowerCase();
    const rawName = ing.name.toLowerCase();
    const q = search.toLowerCase();
    const matchesSearch = localizedName.includes(q) || rawName.includes(q);
    const matchesCat = selectedCat === "all" || ing.category === selectedCat;
    return matchesSearch && matchesCat;
  });

  const categories = Array.from(new Set(ingredients.map((i) => i.category)));

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">{t("nav_ingredients")}</h1>
          <p className="text-sm text-fg-muted">{ingredients.length} съставки</p>
        </div>
        <Link
          href="/ingredients/new"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-terracotta-dark transition-all"
        >
          <Plus className="h-5 w-5" /> Добави
        </Link>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <Input
          type="text"
          placeholder="Търсене..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1"
        />
      </div>

      {/* Category Pills */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedCat("all")}
          className={`min-h-11 rounded-full px-4 py-2 text-sm font-medium transition-all ${
            selectedCat === "all"
              ? "bg-terracotta text-white"
              : "bg-card border border-border text-fg-muted hover:text-fg"
          }`}
        >
          Всички
        </button>
        {categories.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => setSelectedCat(cat)}
            className={`min-h-11 rounded-full px-4 py-2 text-sm font-medium transition-all ${
              selectedCat === cat
                ? "bg-terracotta text-white"
                : "bg-card border border-border text-fg-muted hover:text-fg"
            }`}
          >
            {categoryLabel(cat, locale)}
          </button>
        ))}
      </div>

      {/* Ingredient Grid / List */}
      {filtered.length === 0 ? (
        <Card className="py-8 text-center text-base text-fg-muted">
          Няма съставки, отговарящи на филтъра.
        </Card>
      ) : (
        <ul className="flex flex-col gap-3">
          {filtered.map((ing) => {
            const risk = ing.risk;
            return (
              <li key={ing.id}>
                <Link
                  href={`/ingredients/${ing.id}`}
                  className="flex min-h-14 items-center justify-between gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm hover:bg-card-alt/80 transition-all"
                >
                  <div className="min-w-0">
                    <p className="truncate text-base font-medium">{ingredientName(ing.name, locale)}</p>
                    <p className="text-sm text-fg-muted">
                      {categoryLabel(ing.category, locale)} · {formatIngredientQty(ing.currentQuantity, ing.unit, locale)}
                    </p>
                  </div>

                  <span className={`shrink-0 rounded-full border px-2.5 py-1 text-xs font-semibold ${riskColor(risk)}`}>
                    {localizeRisk(risk, locale)} · {formatDaysLeft(ing.daysLeft)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
