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
      <div className="mb-4">
        <Link href="/invoices" className="text-xs text-fg-muted hover:underline">
          ← Фактури
        </Link>
        <h1 className="text-xl font-semibold">Сканиране на фактура</h1>
        <p className="text-xs text-fg-muted">
          Снимайте или качете фактура (снимка или PDF) и ние ще разпознаем доставчика и артикулите.
        </p>
      </div>
      <Card>
        <ScanUploader />
      </Card>
    </PageTransition>
  );
}
