import { redirect } from "next/navigation";
import Link from "next/link";
import { getSessionUserId } from "@/lib/auth";
import { PageTransition } from "@/components/PageTransition";
import { Card } from "@/components/ui";
import { ScanUploader } from "./ScanUploader";

export default async function ScanInvoicePage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  return (
    <PageTransition>
      <div className="mb-6">
        <Link href="/invoices" className="inline-flex min-h-11 items-center text-base font-medium text-terracotta">
          ← Назад
        </Link>
        <h1 className="text-xl font-semibold">Сканиране на фактура</h1>
        <p className="text-sm text-fg-muted">Снимка или PDF.</p>
      </div>
      <Card>
        <ScanUploader />
      </Card>
    </PageTransition>
  );
}
