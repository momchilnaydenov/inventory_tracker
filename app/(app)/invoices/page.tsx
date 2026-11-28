import Link from "next/link";
import { Camera, Plus, Receipt } from "lucide-react";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { PageTransition } from "@/components/PageTransition";
import { Card } from "@/components/ui";

export default async function InvoicesPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const invoices = await db.invoice.findMany({
    where: { distributor: { userId } },
    orderBy: { date: "desc" },
    include: {
      distributor: { select: { name: true } },
      lineItems: {
        include: {
          ingredient: { select: { name: true, unit: true } },
        },
      },
    },
  });

  return (
    <PageTransition>
      <div className="space-y-6">
      <h1 className="text-xl font-semibold">Фактури</h1>
      <div className="grid grid-cols-2 gap-3">
        <Link
          href="/invoices/scan"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-terracotta px-4 py-2 text-base font-medium text-terracotta hover:bg-terracotta/10 transition-all"
        >
          <Camera className="h-5 w-5" /> Сканирай
        </Link>
        <Link
          href="/invoices/new"
          className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-terracotta px-4 py-2 text-base font-medium text-white shadow-sm hover:bg-terracotta-dark transition-all"
        >
          <Plus className="h-5 w-5" /> Нова
        </Link>
      </div>

      {invoices.length === 0 ? (
        <Card className="py-12 text-center">
          <Receipt className="mx-auto h-10 w-10 text-fg-muted" />
          <h2 className="mt-3 text-base font-semibold">Няма фактури</h2>
          <Link
            href="/invoices/new"
            className="mt-5 inline-flex min-h-11 items-center rounded-full bg-terracotta px-5 py-2.5 text-base font-medium text-white shadow-sm"
          >
            Въведи първата
          </Link>
        </Card>
      ) : (
        <div className="flex flex-col gap-3">
          {invoices.map((invoice) => (
            <Card key={invoice.id}>
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-base font-medium text-fg">{invoice.distributor.name}</p>
                  <p className="text-sm text-fg-muted">
                    {invoice.date.toLocaleDateString("bg-BG", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}{" "}
                    · № {invoice.invoiceNumber}
                  </p>
                </div>
                <span className="shrink-0 text-base font-semibold text-terracotta tabular-nums">
                  {invoice.totalAmount.toFixed(2)} лв
                </span>
              </div>

              <details className="mt-3 border-t border-border/60 pt-1">
                <summary className="flex min-h-11 cursor-pointer items-center text-sm font-medium text-fg-muted">
                  {invoice.lineItems.length} продукта
                </summary>
                <div className="flex flex-wrap gap-2 pb-1">
                  {invoice.lineItems.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex items-center rounded-lg bg-card-alt border border-border px-2 py-1 text-sm text-fg"
                    >
                      {item.ingredient.name} — {item.quantity} {item.ingredient.unit} × {item.unitPrice.toFixed(2)} лв
                    </span>
                  ))}
                </div>
              </details>
            </Card>
          ))}
        </div>
      )}
      </div>
    </PageTransition>
  );
}
