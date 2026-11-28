import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { PageTransition } from "@/components/PageTransition";
import { Card } from "@/components/ui";
import { InvoiceForm } from "../InvoiceForm";

export default async function NewInvoicePage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const [distributors, ingredients] = await Promise.all([
    db.distributor.findMany({
      where: { userId },
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    db.ingredient.findMany({
      where: { userId },
      orderBy: { name: "asc" },
      select: { id: true, name: true, unit: true, costPerUnit: true },
    }),
  ]);

  return (
    <PageTransition>
      <h1 className="mb-6 text-xl font-semibold">Нова фактура</h1>

      <Card>
        <InvoiceForm distributors={distributors} ingredients={ingredients} />
      </Card>
    </PageTransition>
  );
}
