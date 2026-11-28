import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { ImportClient } from "./ImportClient";

export default async function ImportPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Импорт от CSV</h1>
        <p className="text-sm text-fg-muted">Колони: Наименование, Единица, Категория, Наличност, Пар</p>
      </div>
      <ImportClient />
    </div>
  );
}
