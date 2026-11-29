import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/auth";
import { analyzeInvoice } from "@/lib/ocr/engine";

export const runtime = "nodejs";
export const maxDuration = 300;

const MAX_BYTES = 15 * 1024 * 1024;

export async function POST(req: Request) {
  const userId = await requireUserId("invoices");
  if (!userId) return NextResponse.json({ error: "Не сте влезли" }, { status: 401 });

  const form = await req.formData();
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) {
    return NextResponse.json({ error: "Моля, изберете файл." }, { status: 400 });
  }
  const mime = file.type || "application/octet-stream";
  if (!mime.startsWith("image/") && mime !== "application/pdf") {
    return NextResponse.json({ error: "Поддържат се снимки и PDF файлове." }, { status: 400 });
  }
  if (file.size > MAX_BYTES) {
    return NextResponse.json({ error: "Файлът е твърде голям (макс. 15 МБ)." }, { status: 400 });
  }

  const scan = await db.invoiceScan.create({
    data: { userId, fileName: file.name || "invoice", mimeType: mime, status: "pending" },
  });

  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    const { text, result } = await analyzeInvoice(buffer, mime);
    await db.invoiceScan.update({
      where: { id: scan.id },
      data: { rawText: text, result: result as object, status: "parsed" },
    });
    return NextResponse.json({ id: scan.id });
  } catch (e) {
    const msg = e instanceof Error && e.message ? e.message : "Неуспешно разпознаване на файла.";
    await db.invoiceScan.update({ where: { id: scan.id }, data: { status: "failed", error: msg } });
    return NextResponse.json({ error: msg, id: scan.id }, { status: 422 });
  }
}
