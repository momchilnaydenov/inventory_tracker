import { redirect, notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { PageTransition } from "@/components/PageTransition";
import { Card, DangerButton } from "@/components/ui";
import { AllergenBadges } from "@/components/AllergenBadges";
import { RecipeForm } from "../RecipeForm";
import { updateRecipeAction, deleteRecipeAction } from "../actions";

export default async function RecipeDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const { id } = await params;

  const [recipe, ingredients] = await Promise.all([
    db.recipe.findFirst({
      where: { id, userId },
      include: {
        ingredients: true,
      },
    }),
    db.ingredient.findMany({
      where: { userId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, unit: true, costPerUnit: true },
    }),
  ]);

  if (!recipe) notFound();

  const updateAction = updateRecipeAction.bind(null, id);
  const deleteAction = deleteRecipeAction.bind(null, id);

  return (
    <PageTransition>
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">{recipe.name}</h1>
          <p className="text-xs text-fg-muted">Редактиране на съставките и цената</p>
          <div className="mt-1.5">
            <AllergenBadges allergens={recipe.allergens} />
          </div>
        </div>
        <form action={deleteAction}>
          <DangerButton type="submit" className="text-xs py-1.5 px-3">
            Изтрий рецептата
          </DangerButton>
        </form>
      </div>

      <Card>
        <RecipeForm
          action={updateAction}
          ingredients={ingredients}
          initial={{
            name: recipe.name,
            category: recipe.category,
            sellingPrice: recipe.sellingPrice,
            allergens: recipe.allergens,
            rows: recipe.ingredients.map((ri) => ({
              ingredientId: ri.ingredientId,
              quantityRequired: ri.quantityRequired,
            })),
          }}
        />
      </Card>
    </PageTransition>
  );
}
