import Link from "next/link";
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
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Доставчици</h1>
        <Link
          href="/distributors/new"
          className="inline-flex min-h-11 items-center rounded-full bg-terracotta px-4 py-2 text-sm font-medium text-white shadow"
        >
          + Добави
        </Link>
      </div>

      <ul className="mt-5 flex flex-col gap-3">
        {distributors.length === 0 ? (
          <li className="rounded-2xl border border-border bg-card px-5 py-10 text-center text-sm text-fg-muted">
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
                <div className="flex items-center justify-between">
                  <p className="font-medium">{d.name}</p>
                  <span className="text-xs text-fg-muted">{d._count.ingredientsSupplied} съставки</span>
                </div>
                {d.contactName && <p className="mt-1 text-sm text-fg-muted">{d.contactName}</p>}
                <div className="mt-1 flex gap-3 text-xs text-fg-muted">
                  {d.phone && <span>📞 {d.phone}</span>}
                  {d.email && <span>✉️ {d.email}</span>}
                  {d.preferredPaymentTerms && <span>💳 {d.preferredPaymentTerms}</span>}
                </div>
              </Link>
            </li>
          ))
        )}
      </ul>
    </div>
  );
}
