import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { ymdOf } from "@/lib/payroll/calc";
import { fmtEur, monthLabel } from "@/lib/payroll/format";
import { ComputeRunForm } from "./ComputeRunForm";

export default async function RunsPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  const runs = await db.payrollRun.findMany({ where: { userId }, orderBy: { month: "desc" } });
  const current = ymdOf(new Date()).slice(0, 7);

  return (
    <div className="flex flex-col gap-5">
      <ComputeRunForm defaultMonth={current} />
      <ul className="flex flex-col gap-3">
        {runs.length === 0 && (
          <li className="rounded-2xl border border-border bg-card px-5 py-10 text-center text-sm text-fg-muted">Още няма изчислени ведомости.</li>
        )}
        {runs.map((r) => (
          <li key={r.id}>
            <Link href={`/payroll/runs/${r.id}`} className="block rounded-2xl border border-border bg-card px-4 py-4 shadow-sm hover:bg-card-alt/60">
              <div className="flex items-center justify-between">
                <p className="font-medium capitalize">{monthLabel(r.month)}</p>
                <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${r.status === "approved" ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
                  {r.status === "approved" ? "Одобрена" : "Чернова"}
                </span>
              </div>
              <p className="mt-1 text-sm text-fg-muted">Бруто {fmtEur(r.totalGross)} · Нето {fmtEur(r.totalNet)} · Разход {fmtEur(r.totalEmployerCost)}</p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
