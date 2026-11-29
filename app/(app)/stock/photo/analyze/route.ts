import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/auth";
import { ingredientName, unitLabel } from "@/lib/labels";
import { countStockFromPhotos, PhotoCountError, type PhotoImage } from "@/lib/vision/stock-photo";

export const runtime = "nodejs";
export const maxDuration = 120;

const MAX_PHOTOS = 4;
// The browser shrinks photos before upload; this only stops abuse.
const MAX_BYTES = 3 * 1024 * 1024;
const TYPES = ["image/jpeg", "image/png", "image/webp"] as const;

export async function POST(req: Request) {
  const userId = await requireUserId("stock");
  if (!userId) return NextResponse.json({ error: "Нямате достъп." }, { status: 401 });

  const form = await req.formData();
  const files = form.getAll("photo").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length === 0) return NextResponse.json({ error: "Добавете поне една снимка." }, { status: 400 });
  if (files.length > MAX_PHOTOS) return NextResponse.json({ error: `Най-много ${MAX_PHOTOS} снимки наведнъж.` }, { status: 400 });

  const images: PhotoImage[] = [];
  for (const f of files) {
    const type = TYPES.find((t) => t === f.type);
    if (!type) return NextResponse.json({ error: "Поддържат се само снимки (JPG, PNG, WebP)." }, { status: 400 });
    if (f.size > MAX_BYTES) return NextResponse.json({ error: "Снимката е твърде голяма." }, { status: 400 });
    images.push({ mediaType: type, base64: Buffer.from(await f.arrayBuffer()).toString("base64") });
  }

  const ingredients = await db.ingredient.findMany({
    where: { userId, isActive: true },
    select: { id: true, name: true, unit: true, currentQuantity: true },
    orderBy: { name: "asc" },
  });
  if (ingredients.length === 0) {
    return NextResponse.json({ error: "Първо добавете съставки, за да има с какво да се сравнят снимките." }, { status: 400 });
  }

  try {
    const result = await countStockFromPhotos(
      images,
      ingredients.map((i) => ({ ...i, name: ingredientName(i.name), unit: unitLabel(i.unit) })),
    );
    return NextResponse.json(result);
  } catch (e) {
    if (e instanceof PhotoCountError) return NextResponse.json({ error: e.message }, { status: 503 });
    console.error("stock photo count failed", e);
    return NextResponse.json({ error: "Нещо се обърка. Опитайте отново." }, { status: 500 });
  }
}
