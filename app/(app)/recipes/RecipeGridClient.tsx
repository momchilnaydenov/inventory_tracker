"use client";

import Link from "next/link";
import { Card } from "@/components/ui";
import { AllergenBadges } from "@/components/AllergenBadges";
import { useTranslation } from "@/lib/i18n/context";
import { dishName, dishCategory, ingredientName, formatIngredientQty } from "@/lib/labels";

type RecipeWithIngredients = {
  id: string;
  name: string;
  category: string;
  sellingPrice: number;
  allergens: string[];
  ingredients: {
    ingredientId: string;
    quantityRequired: number;
    ingredient: {
      name: string;
      unit: string;
      costPerUnit: number;
    };
  }[];
};

export function RecipeGridClient({ recipes }: { recipes: RecipeWithIngredients[] }) {
  const { t, locale } = useTranslation();

  return (
    <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-4">
      {recipes.map((recipe) => {
        const cost = recipe.ingredients.reduce((sum, ri) => {
          return sum + ri.ingredient.costPerUnit * ri.quantityRequired;
        }, 0);
        const margin = recipe.sellingPrice - cost;
        const marginPercent = recipe.sellingPrice > 0 ? (margin / recipe.sellingPrice) * 100 : 0;

        return (
          <Link key={recipe.id} href={`/recipes/${recipe.id}`}>
            <Card className="hover:border-terracotta/40 h-full flex flex-col justify-between">
              <div>
                <div className="flex items-start justify-between">
                  <div>
                    <span className="inline-block rounded-md bg-terracotta/10 px-2 py-0.5 text-[11px] font-medium text-terracotta mb-1">
                      {dishCategory(recipe.category, locale)}
                    </span>
                    <h3 className="text-base font-semibold text-fg">
                      {dishName(recipe.name, locale)}
                    </h3>
                  </div>
                  <span className="text-base font-bold text-fg tabular-nums">
                    {recipe.sellingPrice.toFixed(2)} {locale === "bg" ? "лв" : "$"}
                  </span>
                </div>

                {recipe.allergens.length > 0 && (
                  <div className="mt-2">
                    <AllergenBadges allergens={recipe.allergens} />
                  </div>
                )}

                {/* Ingredients needed for 1 dish portion */}
                <div className="mt-3 pt-3 border-t border-border/60">
                  <p className="text-xs font-semibold text-fg-muted mb-2">
                    {t("recipe_per_portion")}
                  </p>
                  {recipe.ingredients.length === 0 ? (
                    <p className="text-xs text-fg-muted italic">{t("recipe_no_ingredients")}</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {recipe.ingredients.map((ri) => (
                        <span
                          key={ri.ingredientId}
                          className="inline-flex items-center rounded-lg bg-card-alt border border-border px-2.5 py-1 text-xs text-fg"
                        >
                          <span className="font-medium">
                            {ingredientName(ri.ingredient.name, locale)}:
                          </span>
                          <span className="ml-1 font-bold text-terracotta">
                            {formatIngredientQty(ri.quantityRequired, ri.ingredient.unit, locale)}
                          </span>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-border/60 flex items-center justify-between text-xs">
                <div>
                  <span className="text-fg-muted">{t("recipe_dish_cost")}: </span>
                  <span className="font-semibold text-fg">
                    {cost.toFixed(2)} {locale === "bg" ? "лв" : "$"}
                  </span>
                </div>
                <div>
                  <span className="text-fg-muted">{t("recipe_margin")}: </span>
                  <span
                    className={`font-semibold ${
                      margin >= 0 ? "text-sage-dark" : "text-brick-dark"
                    }`}
                  >
                    {margin.toFixed(2)} {locale === "bg" ? "лв" : "$"} ({marginPercent.toFixed(0)}%)
                  </span>
                </div>
              </div>
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
