import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { PageTransition } from "@/components/PageTransition";
import { Card } from "@/components/ui";
import { bestMatch, mapUnit } from "@/lib/ocr/match";
import type { OcrInvoiceResult } from "@/lib/ocr/parser";
import { ReviewForm, type InitialLine } from "./ReviewForm";

export default async function ReviewScanPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  const { id } = await params;

  const scan = await db.invoiceScan.findFirst({ where: { id, userId } });
  if (!scan) notFound();

  const header = (
    <div className="mb-4">
      <Link href="/invoices/scan" className="text-xs text-fg-muted hover:underline">
        ← Ново сканиране
      </Link>
      <h1 className="text-xl font-semibold">Преглед на фактурата</h1>
      <p className="text-xs text-fg-muted">{scan.fileName}</p>
    </div>
  );

  if (scan.status === "failed" || !scan.result) {
    return (
      <PageTransition>
        {header}
        <Card>
          <p className="text-sm text-red-700">{scan.error || "Неуспешно разпознаване на файла."}</p>
          <Link href="/invoices/scan" className="mt-3 inline-block text-sm text-terracotta underline">
            Опитайте отново
          </Link>
        </Card>
      </PageTransition>
    );
  }
  if (scan.status === "confirmed") {
    return (
      <PageTransition>
        {header}
        <Card>
          <p className="text-sm">Тази фактура вече е потвърдена.</p>
          <Link href="/invoices" className="mt-3 inline-block text-sm text-terracotta underline">
            Към фактурите
          </Link>
        </Card>
      </PageTransition>
    );
  }

  const result = scan.result as unknown as OcrInvoiceResult;
  const [distributors, ingredients] = await Promise.all([
    db.distributor.findMany({ where: { userId }, orderBy: { name: "asc" }, select: { id: true, name: true } }),
    db.ingredient.findMany({
      where: { userId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, unit: true },
    }),
  ]);

  const matchedDistributor = result.vendorName ? bestMatch(result.vendorName, distributors, 0.6) : null;

  const lines: InitialLine[] = (result.items ?? []).map((it, i) => {
    const m = bestMatch(it.description, ingredients, 0.5);
    const qty = it.quantity ?? 1;
    const price = it.unitPrice ?? (it.amount != null && qty ? it.amount / qty : 0);
    return {
      key: i,
      description: it.description,
      ingredientId: m?.id ?? "",
      action: m ? "existing" : "new",
      unit: m ? (m.unit as string) : mapUnit(it.unit),
      quantity: String(qty),
      unitPrice: String(Math.round(price * 100) / 100),
    };
  });

  return (
    <PageTransition>
      {header}
      <ReviewForm
        scanId={scan.id}
        distributors={distributors}
        ingredients={ingredients.map((i) => ({ id: i.id, name: i.name, unit: i.unit as string }))}
        initial={{
          distributorId: matchedDistributor?.id ?? "",
          vendorName: result.vendorName ?? "",
          invoiceNumber: result.invoiceId ?? "",
          date: result.invoiceDate ?? new Date().toISOString().slice(0, 10),
        }}
        lines={lines}
        rawText={scan.rawText ?? ""}
      />
    </PageTransition>
  );
}
