import Link from "next/link";
import { AlertTriangle, AlertOctagon, Info, CheckCircle2, ChevronRight } from "lucide-react";
import { db } from "@/lib/db";
import { guardArea } from "@/lib/guard";
import { kindsForRole, syncAlertsQuietly } from "@/lib/alerts/sync";
import { EmptyState } from "@/components/EmptyState";
import { acknowledgeAlert, acknowledgeAll } from "./actions";

const SEVERITY = {
  critical: { label: "Спешно", icon: AlertOctagon, cls: "border-brick/40 bg-brick/5", badge: "bg-brick text-white" },
  warning: { label: "Внимание", icon: AlertTriangle, cls: "border-amber/50 bg-amber/5", badge: "bg-amber text-fg" },
  info: { label: "Информация", icon: Info, cls: "border-border bg-card", badge: "bg-card-alt text-fg-muted border border-border" },
} as const;
const RANK = { critical: 0, warning: 1, info: 2 } as const;

function since(d: Date, now: Date) {
  const h = Math.floor((now.getTime() - d.getTime()) / 3_600_000);
  if (h < 1) return "току-що";
  if (h < 24) return `от ${h} ч`;
  return `от ${Math.floor(h / 24)} дни`;
}

export default async function AlertsPage() {
  const session = await guardArea("alerts");
  await syncAlertsQuietly(session.tenantId);

  const now = new Date();
  const kinds = kindsForRole(session.role);
  const [active, resolved] = await Promise.all([
    db.alert.findMany({ where: { tenantId: session.tenantId, kind: { in: kinds }, status: { in: ["open", "acknowledged"] } } }),
    db.alert.findMany({
      where: { tenantId: session.tenantId, kind: { in: kinds }, status: "resolved", resolvedAt: { gte: new Date(now.getTime() - 7 * 86_400_000) } },
      orderBy: { resolvedAt: "desc" },
      take: 20,
    }),
  ]);
  active.sort((a, b) =>
    a.status !== b.status ? (a.status === "open" ? -1 : 1) : RANK[a.severity] - RANK[b.severity] || b.firstSeenAt.getTime() - a.firstSeenAt.getTime(),
  );
  const openCount = active.filter((a) => a.status === "open").length;

  return (
    <div className="space-y-6">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Известия</h1>
          <p className="text-sm text-fg-muted">
            {openCount > 0 ? `${openCount} нови` : "Няма нови"} · обновяват се автоматично
          </p>
        </div>
        {openCount > 1 && (
          <form action={acknowledgeAll}>
            <button type="submit" className="min-h-11 rounded-full border border-border bg-white px-4 text-sm font-medium hover:bg-card-alt">
              Видях всички
            </button>
          </form>
        )}
      </div>

      {active.length === 0 ? (
        <EmptyState title="Всичко е наред" description="Когато нещо свършва, фактура чака или заплатите закъсняват, ще го видите тук и на телефона." />
      ) : (
        <ul className="stagger flex flex-col gap-3">
          {active.map((a) => {
            const sev = SEVERITY[a.severity];
            const Icon = sev.icon;
            const seen = a.status === "acknowledged";
            return (
              <li key={a.id} className={`rounded-2xl border px-4 py-3 shadow-sm ${seen ? "border-border bg-card opacity-70" : sev.cls}`}>
                <div className="flex items-start gap-3">
                  <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${sev.badge}`}>{sev.label}</span>
                      <span className="text-sm text-fg-muted">{since(a.firstSeenAt, now)}{seen ? " · видяно" : ""}</span>
                    </div>
                    <p className="mt-1 text-base font-semibold">{a.title}</p>
                    {a.body && <p className="mt-0.5 text-sm text-fg-muted">{a.body}</p>}
                  </div>
                </div>
                <div className="mt-3 flex gap-2">
                  {a.href && (
                    <Link href={a.href} className="inline-flex min-h-11 flex-1 items-center justify-center gap-1 rounded-full bg-terracotta px-4 text-sm font-medium text-white hover:bg-terracotta-dark">
                      Отвори <ChevronRight className="h-4 w-4" />
                    </Link>
                  )}
                  {!seen && (
                    <form action={acknowledgeAlert.bind(null, a.id)} className="flex-1">
                      <button type="submit" className="min-h-11 w-full rounded-full border border-border bg-white px-4 text-sm font-medium hover:bg-card-alt">
                        Видях
                      </button>
                    </form>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {resolved.length > 0 && (
        <section>
          <h2 className="mb-2 text-sm font-semibold text-fg-muted">Решени през последните 7 дни</h2>
          <ul className="flex flex-col gap-2">
            {resolved.map((a) => (
              <li key={a.id} className="flex min-h-11 items-center gap-3 rounded-2xl border border-border bg-card px-4 py-2 text-sm text-fg-muted">
                <CheckCircle2 className="h-4 w-4 shrink-0 text-sage" aria-hidden />
                <span className="min-w-0 flex-1 truncate">{a.title}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-sm text-fg-muted">
        Известия на телефона: <Link href="/settings#notifications" className="font-medium text-terracotta hover:underline">Настройки</Link>
      </p>
    </div>
  );
}
