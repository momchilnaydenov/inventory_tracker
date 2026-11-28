import Link from "next/link";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { ymdOf } from "@/lib/payroll/calc";
import { computeMonth, monthRevenue, labourCost } from "@/lib/payroll/service";
import { fmtEur, fmtHours, monthLabel } from "@/lib/payroll/format";
import { StatCard } from "@/components/StatCard";

export default async function PayrollOverviewPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  const month = ymdOf(new Date()).slice(0, 7);

  const [lines, revenue, latestRun, headcount] = await Promise.all([
    computeMonth(userId, month),
    monthRevenue(userId, month),
    db.payrollRun.findFirst({ where: { userId }, orderBy: { month: "desc" } }),
    db.staff.count({ where: { userId, isActive: true } }),
  ]);
  const cost = lines.reduce((s, l) => s + labourCost(l), 0);
  const hours = lines.reduce((s, l) => s + l.hoursRegular + l.hoursNight + l.hoursHoliday, 0);
  const pct = revenue > 0 ? (cost / revenue) * 100 : null;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Заплати</h1>
        <p className="text-sm text-fg-muted capitalize">{monthLabel(month)} · до момента</p>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <StatCard label="Разход за труд" value={cost} decimals={2} suffix=" €" />
        <StatCard label="Отработени часове" value={hours} decimals={1} suffix=" ч" accent="text-fg" />
        <StatCard label="Активни служители" value={headcount} accent="text-fg" />
        <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <p className="text-sm text-fg-muted">Труд от оборота</p>
          <p className="mt-1 text-3xl font-semibold tracking-tight text-terracotta">{pct === null ? "—" : `${pct.toFixed(1)}%`}</p>
          <p className="mt-1 text-sm text-fg-muted">Оборот: {fmtEur(revenue)}</p>
        </div>
      </div>

      {latestRun ? (
        <Link href={`/payroll/runs/${latestRun.id}`} className="block rounded-2xl border border-border bg-card p-4 shadow-sm hover:bg-card-alt/60">
          <p className="text-sm text-fg-muted">Последна ведомост</p>
          <p className="mt-1 text-base font-medium capitalize">{monthLabel(latestRun.month)} · {latestRun.status === "approved" ? "Одобрена" : "Чернова"}</p>
          <p className="text-sm text-fg-muted">Нето {fmtEur(latestRun.totalNet)} · Общ разход {fmtEur(latestRun.totalEmployerCost)}</p>
        </Link>
      ) : (
        <Link href="/payroll/runs" className="block rounded-2xl border border-dashed border-border bg-card-alt p-4 text-center text-base font-medium text-terracotta">
          Изчисли първата ведомост
        </Link>
      )}
    </div>
  );
}
