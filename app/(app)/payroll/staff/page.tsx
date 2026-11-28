import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { PAY_TYPE_LABELS, PAY_RATE_UNIT } from "@/lib/payroll/format";
import { EmptyState } from "@/components/EmptyState";

export default async function StaffPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  const staff = await db.staff.findMany({ where: { userId }, orderBy: [{ isActive: "desc" }, { name: "asc" }] });

  return (
    <div>
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-semibold">Персонал</h1>
          <p className="text-sm text-fg-muted">{staff.length} служители</p>
        </div>
        <Link href="/payroll/staff/new" className="inline-flex min-h-11 items-center rounded-full bg-terracotta px-4 py-2 text-base font-medium text-white shadow-sm">
          + Добави
        </Link>
      </div>
      {staff.length === 0 ? (
        <div className="mt-5">
          <EmptyState title="Още няма служители" description="Добавете първия служител." actionLabel="Добави служител" actionHref="/payroll/staff/new" />
        </div>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {staff.map((s) => (
            <li key={s.id}>
              <Link href={`/payroll/staff/${s.id}`} className={`block rounded-2xl border border-border bg-card px-4 py-4 shadow-sm hover:bg-card-alt/60 ${s.isActive ? "" : "opacity-60"}`}>
                <div className="flex items-center justify-between gap-2">
                  <p className="text-base font-medium">{s.name}</p>
                  <span className="text-base font-semibold text-terracotta">{s.rate.toLocaleString("bg-BG")} {PAY_RATE_UNIT[s.payType]}</span>
                </div>
                <p className="mt-1 text-sm text-fg-muted">
                  {s.role} · {PAY_TYPE_LABELS[s.payType]}
                  {!s.isActive && " · Неактивен"}
                  {!s.hasDzpo && " · Без ДЗПО"}
                </p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
