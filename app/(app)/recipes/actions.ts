"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/auth";

export async function createRecipeAction(formData: FormData) {
  const userId = await requireUserId("recipes");
  if (!userId) redirect("/login");

  const name = (formData.get("name") as string)?.trim();
  const category = (formData.get("category") as string)?.trim() || "Основни";
  const sellingPrice = parseFloat(formData.get("sellingPrice") as string) || 0;

  const validAllergens = ["gluten", "dairy", "eggs", "nuts", "fish", "soy", "celery", "mustard", "sesame", "sulphites"];
  const allergens = (formData.getAll("allergens") as string[]).filter((a) => validAllergens.includes(a));

  const ingredientIds = formData.getAll("ingredientId[]") as string[];
  const quantitiesRequired = formData.getAll("quantityRequired[]") as string[];

  if (!name) return;

  const recipe = await db.recipe.create({
    data: {
      userId,
      name,
      category,
      sellingPrice,
      allergens,
    },
  });

  const recipeIngredientsData = ingredientIds
    .map((ingId, idx) => ({
      recipeId: recipe.id,
      ingredientId: ingId,
      quantityRequired: parseFloat(quantitiesRequired[idx]) || 0,
    }))
    .filter((ri) => ri.ingredientId && ri.quantityRequired > 0);

  if (recipeIngredientsData.length > 0) {
    await db.recipeIngredient.createMany({
      data: recipeIngredientsData,
    });
  }

  revalidatePath("/recipes");
  revalidatePath("/orders");
  redirect("/recipes");
}

export async function updateRecipeAction(id: string, formData: FormData) {
  const userId = await requireUserId("recipes");
  if (!userId) redirect("/login");

  const name = (formData.get("name") as string)?.trim();
  const category = (formData.get("category") as string)?.trim() || "Основни";
  const sellingPrice = parseFloat(formData.get("sellingPrice") as string) || 0;

  const validAllergens = ["gluten", "dairy", "eggs", "nuts", "fish", "soy", "celery", "mustard", "sesame", "sulphites"];
  const allergens = (formData.getAll("allergens") as string[]).filter((a) => validAllergens.includes(a));

  const ingredientIds = formData.getAll("ingredientId[]") as string[];
  const quantitiesRequired = formData.getAll("quantityRequired[]") as string[];

  if (!name) return;

  await db.recipe.update({
    where: { id },
    data: {
      name,
      category,
      sellingPrice,
      allergens,
    },
  });

  await db.recipeIngredient.deleteMany({
    where: { recipeId: id },
  });

  const recipeIngredientsData = ingredientIds
    .map((ingId, idx) => ({
      recipeId: id,
      ingredientId: ingId,
      quantityRequired: parseFloat(quantitiesRequired[idx]) || 0,
    }))
    .filter((ri) => ri.ingredientId && ri.quantityRequired > 0);

  if (recipeIngredientsData.length > 0) {
    await db.recipeIngredient.createMany({
      data: recipeIngredientsData,
    });
  }

  revalidatePath("/recipes");
  revalidatePath(`/recipes/${id}`);
  revalidatePath("/orders");
  redirect("/recipes");
}

export async function deleteRecipeAction(id: string) {
  const userId = await requireUserId("recipes");
  if (!userId) redirect("/login");

  await db.recipe.delete({ where: { id } });

  revalidatePath("/recipes");
  revalidatePath("/orders");
  redirect("/recipes");
}

