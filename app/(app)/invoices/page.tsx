import Link from "next/link";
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
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Фактури & Доставки</h1>
          <p className="text-xs text-fg-muted">История на приети доставки и фактури от доставчици</p>
        </div>
        <div className="flex flex-wrap justify-end gap-2">
          <Link
            href="/invoices/scan"
            className="inline-flex min-h-11 items-center rounded-full border border-terracotta px-4 py-2 text-sm font-medium text-terracotta hover:bg-terracotta/10 transition-all"
          >
            📷 Сканирай фактура
          </Link>
          <Link
            href="/invoices/new"
            className="inline-flex min-h-11 items-center rounded-full bg-terracotta px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-terracotta-dark transition-all"
          >
            + Вход на фактура
          </Link>
        </div>
      </div>

      {invoices.length === 0 ? (
        <Card className="mt-6 py-12 text-center">
          <p className="text-4xl">🧾</p>
          <h2 className="mt-3 text-base font-semibold">Няма въведени фактури</h2>
          <p className="mt-1 text-xs text-fg-muted max-w-sm mx-auto">
            Въведете получените фактури от доставчиците, за да заприходите наличности и да актуализирате цените на продуктите.
          </p>
          <Link
            href="/invoices/new"
            className="mt-5 inline-block rounded-full bg-terracotta px-5 py-2.5 text-sm font-medium text-white shadow"
          >
            Въведете първа фактура
          </Link>
        </Card>
      ) : (
        <div className="mt-6 flex flex-col gap-3">
          {invoices.map((invoice) => (
            <Card key={invoice.id}>
              <div className="flex items-start justify-between">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-base text-fg">{invoice.distributor.name}</span>
                    <span className="rounded-md bg-card-alt border border-border px-2 py-0.5 text-xs text-fg-muted">
                      № {invoice.invoiceNumber}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-fg-muted">
                    {invoice.date.toLocaleDateString("bg-BG", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                </div>
                <span className="text-base font-bold text-terracotta tabular-nums">
                  {invoice.totalAmount.toFixed(2)} лв
                </span>
              </div>

              <div className="mt-3 pt-3 border-t border-border/60">
                <p className="text-xs font-semibold text-fg-muted mb-1.5">
                  Доставени продукти ({invoice.lineItems.length}):
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {invoice.lineItems.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex items-center rounded-lg bg-card-alt border border-border px-2 py-1 text-xs text-fg"
                    >
                      {item.ingredient.name} — {item.quantity} {item.ingredient.unit} × {item.unitPrice.toFixed(2)} лв
                    </span>
                  ))}
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </PageTransition>
  );
}
