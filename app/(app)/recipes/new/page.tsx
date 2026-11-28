import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { PageTransition } from "@/components/PageTransition";
import { Card } from "@/components/ui";
import { RecipeForm } from "../RecipeForm";
import { createRecipeAction } from "../actions";

export default async function NewRecipePage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const ingredients = await db.ingredient.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    select: { id: true, name: true, unit: true, costPerUnit: true },
  });

  return (
    <PageTransition>
      <div className="mb-4">
        <h1 className="text-xl font-semibold">Нова рецепта</h1>
        <p className="text-xs text-fg-muted">Въведете ястие и нужните продукти за една порция</p>
      </div>

      <Card>
        <RecipeForm action={createRecipeAction} ingredients={ingredients} />
      </Card>
    </PageTransition>
  );
}
