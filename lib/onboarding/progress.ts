import "server-only";
import { db } from "@/lib/db";

export type SetupItem = { key: string; label: string; done: boolean; step: number };

/** Real-data setup progress used by the dashboard checklist. */
export async function getSetupProgress(userId: string) {
  const [user, ingredients, distributors, movements, orders, staff] = await Promise.all([
    db.user.findUnique({
      where: { id: userId },
      select: { restaurantType: true, onboardingCompletedAt: true },
    }),
    db.ingredient.count({ where: { userId } }),
    db.distributor.count({ where: { userId } }),
    db.stockMovement.count({ where: { ingredient: { userId } } }),
    db.order.count({ where: { recipe: { userId } } }),
    db.staff.count({ where: { userId } }),
  ]);
  const items: SetupItem[] = [
    { key: "type", label: "Тип заведение", done: !!user?.restaurantType, step: 0 },
    { key: "ingredients", label: "Съставки", done: ingredients > 0, step: 1 },
    { key: "distributors", label: "Доставчици", done: distributors > 0, step: 2 },
    { key: "count", label: "Първо преброяване", done: movements > 0, step: 3 },
    { key: "sales", label: "Продажби", done: orders > 0, step: 4 },
    { key: "staff", label: "Персонал", done: staff > 0, step: 5 },
  ];
  return { items, completed: !!user?.onboardingCompletedAt };
}
