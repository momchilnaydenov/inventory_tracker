import Link from "next/link";
import { Check, Download } from "lucide-react";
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
    <div className={`flex justify-between gap-3 py-1.5 text-base ${strong ? "font-semibold" : ""}`}>
      <span className={strong ? "" : "text-fg-muted"}>{k}</span>
      <span className="tabular-nums">{v}</span>
    </div>
  );

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap items-center gap-3">
        <Link href="/payroll/runs" className="inline-flex min-h-11 items-center py-2 pr-3 text-terracotta">← Назад</Link>
        <h1 className="text-xl font-semibold capitalize">{monthLabel(run.month)}</h1>
        <span className={`rounded-full px-2.5 py-1 text-sm font-medium ${approved ? "bg-green-100 text-green-800" : "bg-amber-100 text-amber-800"}`}>
          {approved ? "Одобрена" : "Чернова"}
        </span>
      </div>

      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="mb-2 text-base font-semibold">Общо</h2>
        <Row k="Бруто заплати" v={fmtEur(run.totalGross)} />
        <Row k="Осигуровки (служител)" v={fmtEur(totalContrib)} />
        <Row k="Данък общ доход" v={fmtEur(totalTax)} />
        <Row k="Нето за изплащане" v={fmtEur(run.totalNet)} strong />
        <Row k="Осигуровки (работодател)" v={fmtEur(totalEr)} />
        <Row k="Общ разход за труд" v={fmtEur(run.totalEmployerCost)} strong />
        <Row k="Оборот за месеца" v={fmtEur(revenue)} />
        <Row k="Труд % от оборота" v={pct === null ? "—" : `${pct.toFixed(1)}%`} strong />
      </div>

      <div className="grid grid-cols-2 gap-3">
        <a href={`/api/payroll/${run.id}/export`} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full border border-border bg-white px-5 text-base font-medium hover:bg-card-alt">
          <Download className="h-5 w-5" /> Excel
        </a>
        {approved ? (
          <span className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-green-100 px-5 text-base font-medium text-green-800"><Check className="h-5 w-5" /> Одобрена</span>
        ) : (
          <form action={approveRun.bind(null, run.id)}>
            <button type="submit" className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-terracotta px-5 text-base font-medium text-white shadow-sm hover:bg-terracotta-dark">
              Одобри
            </button>
          </form>
        )}
      </div>

      <p role="note" className="text-sm text-fg-muted">Подготовка за счетоводителя, не е официален фиш.</p>

      <section>
        <h2 className="mb-3 text-base font-semibold">Служители</h2>
        <ul className="flex flex-col gap-4">
          {run.lines.map((l) => (
            <li key={l.id} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate text-base font-medium">{l.staff.name}</p>
                  <p className="text-sm text-fg-muted">{l.staff.role}</p>
                </div>
                <div className="text-right">
                  <p className="text-xl font-semibold tabular-nums text-terracotta">{fmtEur(l.net)}</p>
                  <p className="text-sm text-fg-muted">нето</p>
                </div>
              </div>
              <dl className="mt-3 grid grid-cols-2 gap-x-4 gap-y-2 border-t border-border/70 pt-3 text-sm">
                <div><dt className="text-fg-muted">Бруто</dt><dd className="font-medium tabular-nums">{fmtEur(l.gross)}</dd></div>
                <div><dt className="text-fg-muted">Данък</dt><dd className="font-medium tabular-nums">{fmtEur(l.incomeTax)}</dd></div>
                <div><dt className="text-fg-muted">Осигуровки (служ.)</dt><dd className="font-medium tabular-nums">{fmtEur(l.employeeContrib)}</dd></div>
                <div><dt className="text-fg-muted">Осигуровки (раб.)</dt><dd className="font-medium tabular-nums">{fmtEur(l.employerContrib)}</dd></div>
                <div className="col-span-2"><dt className="text-fg-muted">Часове: редовни / нощни / празн.</dt><dd className="font-medium tabular-nums">{fmtHours(l.hoursRegular)} / {fmtHours(l.hoursNight)} / {fmtHours(l.hoursHoliday)}</dd></div>
              </dl>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
