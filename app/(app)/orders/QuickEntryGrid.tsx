"use client";

import { useState, useTransition } from "react";
import { motion } from "framer-motion";
import { logOrder } from "./actions";

type Recipe = { id: string; name: string; sellingPrice: number };

export function QuickEntryGrid({ recipes }: { recipes: Recipe[] }) {
  const [counts, setCounts] = useState<Record<string, number>>({});
  const [isPending, startTransition] = useTransition();

  function bump(recipeId: string) {
    setCounts((c) => ({ ...c, [recipeId]: (c[recipeId] ?? 0) + 1 }));
    startTransition(async () => {
      await logOrder(recipeId, 1);
    });
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {recipes.map((recipe) => (
        <motion.button
          key={recipe.id}
          type="button"
          onClick={() => bump(recipe.id)}
          whileTap={{ scale: 0.96 }}
          disabled={isPending}
          className="relative flex flex-col items-start rounded-2xl border border-border bg-card min-h-20 p-4 text-left shadow-sm transition-colors hover:border-terracotta/40 disabled:opacity-70"
        >
          <p className="text-base font-medium">{recipe.name}</p>
          <p className="mt-1 text-sm text-fg-muted">{recipe.sellingPrice.toFixed(2)} лв</p>
          {counts[recipe.id] ? (
            <motion.span
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="absolute -right-2 -top-2 flex h-7 min-w-7 items-center justify-center rounded-full bg-terracotta px-1.5 text-sm font-semibold text-white shadow-sm"
            >
              {counts[recipe.id]}
            </motion.span>
          ) : null}
        </motion.button>
      ))}
    </div>
  );
}
