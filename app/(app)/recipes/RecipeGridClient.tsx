"use client";

import Link from "next/link";
import { Card } from "@/components/ui";
import { AllergenBadges } from "@/components/AllergenBadges";
import { useTranslation } from "@/lib/i18n/context";
import { dishName, dishCategory } from "@/lib/labels";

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
  const { locale } = useTranslation();

  return (
    <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
      {recipes.map((recipe) => {
        const cost = recipe.ingredients.reduce((sum, ri) => {
          return sum + ri.ingredient.costPerUnit * ri.quantityRequired;
        }, 0);
        const margin = recipe.sellingPrice - cost;
        const marginPercent = recipe.sellingPrice > 0 ? (margin / recipe.sellingPrice) * 100 : 0;
        const cur = locale === "bg" ? "лв" : "$";

        return (
          <Link key={recipe.id} href={`/recipes/${recipe.id}`}>
            <Card className="hover:border-terracotta/40 h-full">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <h2 className="text-base font-medium text-fg">{dishName(recipe.name, locale)}</h2>
                  <p className="text-sm text-fg-muted">
                    {dishCategory(recipe.category, locale)} · {recipe.ingredients.length} съставки
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-base font-semibold tabular-nums">
                    {recipe.sellingPrice.toFixed(2)} {cur}
                  </p>
                  <p className={`text-sm tabular-nums ${margin >= 0 ? "text-sage-dark" : "text-brick-dark"}`}>
                    марж {marginPercent.toFixed(0)}%
                  </p>
                </div>
              </div>
              {recipe.allergens.length > 0 && (
                <div className="mt-3">
                  <AllergenBadges allergens={recipe.allergens} />
                </div>
              )}
            </Card>
          </Link>
        );
      })}
    </div>
  );
}
