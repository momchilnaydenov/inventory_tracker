import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { ImportClient } from "./ImportClient";

export default async function ImportPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  return (
    <div>
      <h1 className="text-xl font-semibold">Импорт от CSV</h1>
      <p className="mt-1 text-sm text-fg-muted">
        Качете CSV файл с колони: Наименование, Единица, Категория, Наличност, Пар
      </p>
      <ImportClient />
    </div>
  );
}
