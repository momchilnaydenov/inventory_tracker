import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { monthRevenue } from "@/lib/payroll/service";
import { fmtEur, fmtHours, monthLabel } from "@/lib/payroll/format";
import { approveRun } from "../../actions";

export default async function RunDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  const { id } = await params;
  const run = await db.payrollRun.findFirst({
    where: { id, userId },
    include: { lines: { include: { staff: true }, orderBy: { staff: { name: "asc" } } } },
  });
  if (!run) notFound();

  const revenue = await monthRevenue(userId, run.month);
  const lines = run.lines;
  const sum = (f: (l: (typeof lines)[number]) => number) => lines.reduce((s, l) => s + f(l), 0);
  const totalContrib = sum((l) => l.employeeContrib);
  const totalTax = sum((l) => l.incomeTax);
  const totalEr = sum((l) => l.employerContrib);
  const pct = revenue > 0 ? (run.totalEmployerCost / revenue) * 100 : null;
  const approved = run.status === "approved";

  const Row = ({ k, v, strong }: { k: string; v: string; strong?: boolean }) => (
    <div className={`flex justify-between py-1 text-sm ${strong ? "font-semibold" : ""}`}>
      <span className={strong ? "" : "text-fg-muted"}>{k}</span>
      <span>{v}</span>
    </div>
  );

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Link href="/payroll/runs" className="inline-flex min-h-11 items-center py-2 pr-3 text-terracotta">← Назад</Link>
        <h2 className="text-lg font-semibold capitalize">{monthLabel(run.month)}</h2>
        <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${approved ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
          {approved ? "Одобрена" : "Чернова"}
        </span>
      </div>

      <p role="note" className="rounded-xl border border-amber-300 bg-amber-50 px-3 py-2 text-sm text-amber-900">
        Изчислението е подготовка за счетоводителя, не е официален фиш.
      </p>

      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h3 className="mb-1 font-medium">Общо</h3>
        <Row k="Бруто заплати" v={fmtEur(run.totalGross)} />
        <Row k="Осигуровки (служител)" v={fmtEur(totalContrib)} />
        <Row k="Данък общ доход" v={fmtEur(totalTax)} />
        <Row k="Нето за изплащане" v={fmtEur(run.totalNet)} strong />
        <Row k="Осигуровки (работодател)" v={fmtEur(totalEr)} />
        <Row k="Общ разход за труд" v={fmtEur(run.totalEmployerCost)} strong />
        <Row k="Оборот за месеца" v={fmtEur(revenue)} />
        <Row k="Разход за труд % от оборота" v={pct === null ? "—" : `${pct.toFixed(1)}%`} strong />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <a href={`/api/payroll/${run.id}/export`} className="inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-white px-5 text-sm font-medium hover:bg-card-alt">
          Свали Excel
        </a>
        {approved ? (
          <span className="inline-flex min-h-11 items-center justify-center rounded-full bg-green-100 px-5 text-sm font-medium text-green-800">Одобрена ✓</span>
        ) : (
          <form action={approveRun.bind(null, run.id)}>
            <button type="submit" className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-terracotta px-5 text-sm font-medium text-white shadow-sm hover:bg-terracotta-dark">
              Одобри
            </button>
          </form>
        )}
      </div>

      <ul className="flex flex-col gap-3">
        {run.lines.map((l) => (
          <li key={l.id} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="font-medium">{l.staff.name} <span className="text-sm font-normal text-fg-muted">· {l.staff.role}</span></p>
              <span className="text-base font-semibold text-terracotta">{fmtEur(l.net)}</span>
            </div>
            <div className="mt-2">
              <Row k="Часове: редовни / нощни / празнични" v={`${fmtHours(l.hoursRegular)} / ${fmtHours(l.hoursNight)} / ${fmtHours(l.hoursHoliday)}`} />
              <Row k="Бруто" v={fmtEur(l.gross)} />
              <Row k="Осигуровки (служител)" v={fmtEur(l.employeeContrib)} />
              <Row k="Данък общ доход" v={fmtEur(l.incomeTax)} />
              <Row k="Нето" v={fmtEur(l.net)} strong />
              <Row k="Осигуровки (работодател)" v={fmtEur(l.employerContrib)} />
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
