import Link from "next/link";
import { db } from "@/lib/db";
import { guardArea } from "@/lib/guard";
import { EmptyState } from "@/components/EmptyState";

const TZ = "Europe/Sofia";

function dayKey(d: Date) {
  return d.toLocaleDateString("bg-BG", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" });
}

export default async function ActivityPage() {
  const { tenantId } = await guardArea("activity");
  const rows = await db.activityLog.findMany({
    where: { tenantId },
    orderBy: { createdAt: "desc" },
    take: 200,
  });

  const groups: { day: string; rows: typeof rows }[] = [];
  for (const r of rows) {
    const day = dayKey(r.createdAt);
    const last = groups[groups.length - 1];
    if (last?.day === day) last.rows.push(r);
    else groups.push({ day, rows: [r] });
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Активност</h1>
        <p className="text-sm text-fg-muted">Кой какво е направил — последните 200 действия.</p>
      </div>
      {rows.length === 0 ? (
        <EmptyState title="Още няма действия" description="Тук ще виждате отчетени наличности, брак, фактури, заплати и промени в екипа." />
      ) : (
        groups.map((g) => (
          <section key={g.day}>
            <h2 className="mb-2 text-sm font-semibold capitalize text-fg-muted">{g.day}</h2>
            <ul className="stagger flex flex-col gap-2">
              {g.rows.map((r) => {
                const inner = (
                  <>
                    <span className="w-12 shrink-0 pt-0.5 text-sm tabular-nums text-fg-muted">
                      {r.createdAt.toLocaleTimeString("bg-BG", { timeZone: TZ, hour: "2-digit", minute: "2-digit" })}
                    </span>
                    <span className="min-w-0">
                      <span className="block text-base">{r.summary}</span>
                      <span className="block truncate text-sm text-fg-muted">{r.actorName ?? "Системата"}</span>
                    </span>
                  </>
                );
                const cls = "flex min-h-11 gap-3 rounded-2xl border border-border bg-card px-4 py-3 shadow-sm";
                return (
                  <li key={r.id}>
                    {r.href ? (
                      <Link href={r.href} className={`${cls} hover:bg-card-alt`}>{inner}</Link>
                    ) : (
                      <div className={cls}>{inner}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        ))
      )}
    </div>
  );
}
