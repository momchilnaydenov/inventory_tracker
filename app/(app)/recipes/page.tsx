import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { PageTransition } from "@/components/PageTransition";
import { RecipeHeaderClient } from "./RecipeHeaderClient";
import { RecipeGridClient } from "./RecipeGridClient";

export default async function RecipesPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const recipes = await db.recipe.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    include: {
      ingredients: {
        include: {
          ingredient: {
            select: { name: true, unit: true, costPerUnit: true },
          },
        },
      },
    },
  });

  return (
    <PageTransition>
      <RecipeHeaderClient hasRecipes={recipes.length > 0} />
      {recipes.length > 0 && <RecipeGridClient recipes={recipes} />}
    </PageTransition>
  );
}


