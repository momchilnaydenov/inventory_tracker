"use client";

import Link from "next/link";
import { useTranslation } from "@/lib/i18n/context";
import { Card } from "@/components/ui";

export function RecipeHeaderClient({ hasRecipes }: { hasRecipes: boolean }) {
  const { t } = useTranslation();

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">{t("recipe_title")}</h1>
          <p className="text-xs text-fg-muted">{t("recipe_subtitle")}</p>
        </div>
        <Link
          href="/recipes/new"
          className="rounded-full bg-terracotta px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-terracotta-dark transition-all"
        >
          {t("recipe_add_btn")}
        </Link>
      </div>

      {!hasRecipes && (
        <Card className="mt-6 py-12 text-center">
          <p className="text-4xl">👨‍🍳</p>
          <h2 className="mt-3 text-base font-semibold">{t("recipe_empty_title")}</h2>
          <p className="mt-1 text-xs text-fg-muted max-w-sm mx-auto">
            {t("recipe_empty_desc")}
          </p>
          <Link
            href="/recipes/new"
            className="mt-5 inline-block rounded-full bg-terracotta px-5 py-2.5 text-sm font-medium text-white shadow"
          >
            {t("recipe_first_btn")}
          </Link>
        </Card>
      )}
    </div>
  );
}
