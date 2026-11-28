import Link from "next/link";
import { Plus } from "lucide-react";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";

export default async function DistributorsPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const distributors = await db.distributor.findMany({
    where: { userId },
    orderBy: { name: "asc" },
    include: { _count: { select: { ingredientsSupplied: true } } },
  });

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-xl font-semibold">Доставчици</h1>
        <Link
          href="/distributors/new"
          className="inline-flex min-h-11 items-center gap-1.5 rounded-full bg-terracotta px-4 py-2 text-base font-medium text-white shadow-sm"
        >
          <Plus className="h-5 w-5" /> Добави
        </Link>
      </div>

      <ul className="flex flex-col gap-3">
        {distributors.length === 0 ? (
          <li className="rounded-2xl border border-border bg-card px-5 py-10 text-center text-base text-fg-muted">
            Все още няма доставчици.{" "}
            <Link href="/distributors/new" className="text-terracotta font-medium">
              Добавете първия
            </Link>
          </li>
        ) : (
          distributors.map((d) => (
            <li key={d.id}>
              <Link
                href={`/distributors/${d.id}`}
                className="block rounded-2xl border border-border bg-card px-4 py-4 shadow-sm hover:bg-card-alt/60"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="truncate text-base font-medium">{d.name}</p>
                    <p className="truncate text-sm text-fg-muted">{d.phone ?? d.contactName ?? "—"}</p>
                  </div>
                  <span className="shrink-0 text-sm text-fg-muted">{d._count.ingredientsSupplied} съставки</span>
                </div>
              </Link>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
