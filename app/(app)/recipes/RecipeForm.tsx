"use client";

import { X } from "lucide-react";
import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Input, Label, PrimaryButton, SecondaryButton, Select } from "@/components/ui";
import { unitLabel, ingredientName } from "@/lib/labels";
import { ALLERGENS } from "@/components/AllergenBadges";
import { useTranslation } from "@/lib/i18n/context";

type IngredientOption = { id: string; name: string; unit: string; costPerUnit: number };

type Row = { key: number; ingredientId: string; quantityRequired: string };

export function RecipeForm({
  action,
  ingredients,
  initial,
}: {
  action: (formData: FormData) => void;
  ingredients: IngredientOption[];
  initial?: {
    name: string;
    category: string;
    sellingPrice: number;
    allergens?: string[];
    rows: { ingredientId: string; quantityRequired: number }[];
  };
}) {
  const { t, locale } = useTranslation();
  const [rows, setRows] = useState<Row[]>(
    initial && initial.rows.length > 0
      ? initial.rows.map((r, i) => ({
          key: i,
          ingredientId: r.ingredientId,
          quantityRequired: String(r.quantityRequired),
        }))
      : [{ key: 0, ingredientId: ingredients[0]?.id ?? "", quantityRequired: "" }]
  );
  const [allergens, setAllergens] = useState<string[]>(initial?.allergens ?? []);
  const [sellingPrice, setSellingPrice] = useState(initial?.sellingPrice ?? 0);
  const nextKey = useMemo(() => rows.reduce((m, r) => Math.max(m, r.key), 0) + 1, [rows]);

  const ingredientById = useMemo(
    () => new Map(ingredients.map((i) => [i.id, i])),
    [ingredients]
  );

  const cost = rows.reduce((sum, r) => {
    const ing = ingredientById.get(r.ingredientId);
    const qty = Number(r.quantityRequired) || 0;
    return sum + (ing ? ing.costPerUnit * qty : 0);
  }, 0);
  const margin = sellingPrice - cost;
  const marginPercent = sellingPrice > 0 ? (margin / sellingPrice) * 100 : 0;

  function addRow() {
    setRows((r) => [...r, { key: nextKey, ingredientId: ingredients[0]?.id ?? "", quantityRequired: "" }]);
  }

  function removeRow(key: number) {
    setRows((r) => r.filter((row) => row.key !== key));
  }

  return (
    <form action={action} className="flex flex-col gap-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label>{t("recipe_dish_name")}</Label>
          <Input name="name" required defaultValue={initial?.name} placeholder="e.g. Margherita Pizza" />
        </div>
        <div>
          <Label>{t("recipe_category")}</Label>
          <Input name="category" required defaultValue={initial?.category} placeholder="e.g. Mains, Starters" />
        </div>
      </div>
      <div>
        <Label>{t("recipe_selling_price")}</Label>
        <Input
          name="sellingPrice"
          type="number"
          step="0.01"
          required
          value={sellingPrice}
          onChange={(e) => setSellingPrice(Number(e.target.value) || 0)}
        />
      </div>

      <div>
        <Label>Алергени</Label>
        <div className="flex flex-wrap gap-2">
          {ALLERGENS.map((a) => {
            const on = allergens.includes(a.key);
            return (
              <button
                key={a.key}
                type="button"
                aria-pressed={on}
                onClick={() =>
                  setAllergens((cur) => (on ? cur.filter((k) => k !== a.key) : [...cur, a.key]))
                }
                className={`min-h-11 rounded-full border px-4 text-sm font-medium transition-colors ${
                  on
                    ? "border-amber-400 bg-amber-100 text-amber-900"
                    : "border-border bg-card text-fg-muted hover:text-fg"
                }`}
              >
                {on ? "✓ " : ""}
                {a.label}
              </button>
            );
          })}
        </div>
        {allergens.map((k) => (
          <input key={k} type="hidden" name="allergens" value={k} />
        ))}
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <Label>{t("recipe_ingredients_label")}</Label>
          <button
            type="button"
            onClick={addRow}
            className="text-sm font-semibold text-terracotta hover:text-terracotta-dark"
          >
            {t("recipe_add_ing")}
          </button>
        </div>
        <div className="flex flex-col gap-3">
          <AnimatePresence initial={false}>
            {rows.map((row) => {
              const ing = ingredientById.get(row.ingredientId);
              return (
                <motion.div
                  key={row.key}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex items-center gap-2 sm:gap-3"
                >
                  <Select
                    name="ingredientId[]"
                    value={row.ingredientId}
                    onChange={(e) =>
                      setRows((rs) =>
                        rs.map((r) => (r.key === row.key ? { ...r, ingredientId: e.target.value } : r))
                      )
                    }
                    className="flex-1"
                  >
                    {ingredients.map((i) => (
                      <option key={i.id} value={i.id}>
                        {ingredientName(i.name, locale)} ({i.costPerUnit.toFixed(2)} {locale === "bg" ? "лв" : "$"}/{unitLabel(i.unit, locale)})
                      </option>
                    ))}
                  </Select>
                  <Input
                    name="quantityRequired[]"
                    type="number"
                    step="0.001"
                    placeholder="Qty"
                    value={row.quantityRequired}
                    onChange={(e) =>
                      setRows((rs) =>
                        rs.map((r) =>
                          r.key === row.key ? { ...r, quantityRequired: e.target.value } : r
                        )
                      )
                    }
                    className="w-24 sm:w-28"
                  />
                  <span className="w-10 text-sm text-fg-muted shrink-0">{ing ? unitLabel(ing.unit, locale) : ""}</span>
                  <button
                    type="button"
                    onClick={() => removeRow(row.key)}
                    className="text-sm font-medium text-brick hover:text-brick-dark px-1 py-1 shrink-0"
                  >
                    <X className="h-5 w-5" />
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {ingredients.length === 0 && (
            <p className="text-sm text-fg-muted">
              {t("recipe_no_ingredients")}
            </p>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-card-alt border border-border p-4 text-sm flex flex-wrap justify-between items-center gap-2">
        <div>
          <span className="text-fg-muted">{t("recipe_dish_cost")}: </span>
          <span className="font-semibold text-fg">{cost.toFixed(2)} {locale === "bg" ? "лв" : "$"}</span>
        </div>
        <div>
          <span className="text-fg-muted">{t("recipe_margin")}: </span>
          <span className={`font-semibold ${margin >= 0 ? "text-sage-dark" : "text-brick-dark"}`}>
            {margin.toFixed(2)} {locale === "bg" ? "лв" : "$"} ({marginPercent.toFixed(0)}%)
          </span>
        </div>
      </div>

      <div className="flex gap-3 mt-2">
        <PrimaryButton type="submit">{t("recipe_save")}</PrimaryButton>
        <Link href="/recipes">
          <SecondaryButton type="button">{t("recipe_cancel")}</SecondaryButton>
        </Link>
      </div>
    </form>
  );
}


