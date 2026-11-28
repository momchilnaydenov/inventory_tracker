import Link from "next/link";
import { redirect } from "next/navigation";
import { X } from "lucide-react";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { fromSofia, sofiaParts, ymdOf, isHoliday } from "@/lib/payroll/calc";
import { DAYS_BG } from "@/lib/payroll/format";
import { EmptyState } from "@/components/EmptyState";
import { AddShiftForm } from "./AddShiftForm";
import { deleteShift } from "../actions";

function addDays(ymd: string, n: number) {
  const [y, m, d] = ymd.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10);
}
function mondayOf(ymd: string) {
  const [y, m, d] = ymd.split("-").map(Number);
  const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7; // Mon=0
  return addDays(ymd, -dow);
}
const hhmm = (d: Date) => {
  const p = sofiaParts(d);
  return `${String(p.h).padStart(2, "0")}:${String(p.mi).padStart(2, "0")}`;
};
const dayLabel = (ymd: string) => {
  const [y, m, d] = ymd.split("-").map(Number);
  const dow = (new Date(Date.UTC(y, m - 1, d)).getUTCDay() + 6) % 7;
  return `${DAYS_BG[dow]} ${String(d).padStart(2, "0")}.${String(m).padStart(2, "0")}`;
};

export default async function ShiftsPage({ searchParams }: { searchParams: Promise<{ week?: string }> }) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  const sp = await searchParams;
  const today = ymdOf(new Date());
  const monday = mondayOf(/^\d{4}-\d{2}-\d{2}$/.test(sp.week ?? "") ? sp.week! : today);
  const nextMonday = addDays(monday, 7);
  const toParts = (ymd: string) => ymd.split("-").map(Number) as [number, number, number];
  const from = fromSofia(...toParts(monday));
  const to = fromSofia(...toParts(nextMonday));

  const staff = await db.staff.findMany({
    where: { userId, OR: [{ isActive: true }, { shifts: { some: { startAt: { gte: from, lt: to } } } }] },
    include: { shifts: { where: { startAt: { gte: from, lt: to } }, orderBy: { startAt: "asc" } } },
    orderBy: { name: "asc" },
  });

  const sunday = addDays(monday, 6);
  const range = `${dayLabel(monday).slice(3)} – ${dayLabel(sunday).slice(3)}.${sunday.slice(0, 4)}`;

  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-xl font-semibold">Смени</h1>
      <div className="flex items-center justify-between gap-2">
        <Link href={`/payroll/shifts?week=${addDays(monday, -7)}`} className="inline-flex min-h-11 items-center rounded-full border border-border bg-white px-4 text-sm font-medium">← Предишна</Link>
        <div className="text-center">
          <p className="text-base font-semibold">{range}</p>
          {monday !== mondayOf(today) && (
            <Link href="/payroll/shifts" className="text-sm text-terracotta">Към тази седмица</Link>
          )}
        </div>
        <Link href={`/payroll/shifts?week=${nextMonday}`} className="inline-flex min-h-11 items-center rounded-full border border-border bg-white px-4 text-sm font-medium">Следваща →</Link>
      </div>

      {staff.length === 0 ? (
        <EmptyState title="Няма персонал" description="Първо добавете служители, за да планирате смени." actionLabel="Добави служител" actionHref="/payroll/staff/new" />
      ) : (
        <>
          <AddShiftForm staff={staff.map((s) => ({ id: s.id, name: s.name }))} defaultDate={today >= monday && today < nextMonday ? today : monday} />
          <ul className="flex flex-col gap-3">
            {staff.map((s) => {
              const totalMin = s.shifts.reduce((a, x) => a + (x.endAt.getTime() - x.startAt.getTime()) / 60000 - x.breakMinutes, 0);
              return (
                <li key={s.id} className="rounded-2xl border border-border bg-card p-4 shadow-sm">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-base font-medium">{s.name}</p>
                      <p className="text-sm text-fg-muted">{s.role}</p>
                    </div>
                    <span className="text-base font-semibold text-terracotta">{Math.round((totalMin / 60) * 100) / 100} ч</span>
                  </div>
                  {s.shifts.length === 0 ? (
                    <p className="mt-2 text-sm text-fg-muted">Няма смени.</p>
                  ) : (
                    <ul className="mt-2 divide-y divide-border/70">
                      {s.shifts.map((sh) => {
                        const ymd = ymdOf(sh.startAt);
                        return (
                          <li key={sh.id} className="flex min-h-11 items-center justify-between gap-2 py-1.5">
                            <div className="text-base">
                              <span className="font-medium">{dayLabel(ymd)}</span>{" "}
                              {hhmm(sh.startAt)}–{hhmm(sh.endAt)}
                              {sh.breakMinutes > 0 && <span className="text-fg-muted"> · почивка {sh.breakMinutes} мин</span>}
                              {isHoliday(ymd) && <span className="ml-1 rounded-full bg-amber-100 px-2 py-0.5 text-sm text-amber-800">празник</span>}
                            </div>
                            <form action={deleteShift.bind(null, sh.id)}>
                              <button type="submit" aria-label="Изтрий смяната" className="inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-brick hover:bg-brick/10"><X className="h-5 w-5" /></button>
                            </form>
                          </li>
                        );
                      })}
                    </ul>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
    </div>
  );
}
