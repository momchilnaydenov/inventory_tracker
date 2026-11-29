import { db } from "@/lib/db";
import { guardArea } from "@/lib/guard";
import { ingredientName, unitLabel } from "@/lib/labels";
import { PhotoCount } from "./PhotoCount";

export default async function StockPhotoPage() {
  const { tenantId } = await guardArea("stock");
  const ingredients = await db.ingredient.findMany({
    where: { userId: tenantId, isActive: true },
    select: { id: true, name: true, unit: true, currentQuantity: true },
    orderBy: { name: "asc" },
  });

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-xl font-semibold">Склад от снимки</h1>
        <p className="text-sm text-fg-muted">
          Снимайте рафтовете и хладилниците — системата разпознава продуктите и предлага количества. Вие проверявате и потвърждавате.
        </p>
      </div>
      <PhotoCount
        ingredients={ingredients.map((i) => ({ ...i, name: ingredientName(i.name), unit: unitLabel(i.unit) }))}
      />
    </div>
  );
}
