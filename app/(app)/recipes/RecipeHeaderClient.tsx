"use client";

import Link from "next/link";
import { Plus, ChefHat } from "lucide-react";
import { useTranslation } from "@/lib/i18n/context";
import { Card } from "@/components/ui";

export function RecipeHeaderClient({ hasRecipes }: { hasRecipes: boolean }) {
  const { t } = useTranslation();

  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">{t("recipe_title")}</h1>
          <p className="text-sm text-fg-muted">Ястията, техните съставки и себестойност. Оттук се знае колко струва всяка порция.</p>
        </div>
        <Link
          href="/recipes/new"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-terracotta-dark transition-all"
        >
          <Plus className="h-5 w-5" /> Нова
        </Link>
      </div>

      {!hasRecipes && (
        <Card className="mt-6 py-12 text-center">
          <ChefHat className="mx-auto h-10 w-10 text-fg-muted" />
          <h2 className="mt-3 text-base font-semibold">{t("recipe_empty_title")}</h2>
          <Link
            href="/recipes/new"
            className="mt-5 inline-flex min-h-11 items-center rounded-full bg-terracotta px-5 py-2.5 text-base font-medium text-white shadow-sm"
          >
            {t("recipe_first_btn")}
          </Link>
        </Card>
      )}
    </div>
  );
}
