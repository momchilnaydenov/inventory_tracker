import { headers } from "next/headers";
import Link from "next/link";
import { db } from "@/lib/db";
import { guardArea } from "@/lib/guard";
import { assignableRoles, ROLE_HINTS, ROLE_LABELS, type Role } from "@/lib/permissions";
import { ActionForm } from "@/components/ActionForm";
import { Label, PrimaryButton, Select } from "@/components/ui";
import { createInvite, revokeInvite, changeRole, removeMember } from "./actions";
import { CopyLinkButton } from "./CopyLinkButton";

function fmtDate(d: Date) {
  return d.toLocaleDateString("bg-BG", { day: "numeric", month: "short", timeZone: "Europe/Sofia" });
}

export default async function TeamPage() {
  const session = await guardArea("team");
  const { tenantId } = session;
  const canAssign = assignableRoles(session.role);

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  const base = `${proto}://${host}`;

  const [owner, members, invites, staff] = await Promise.all([
    db.user.findUnique({ where: { id: tenantId }, select: { email: true } }),
    db.membership.findMany({
      where: { tenantId },
      include: { user: { select: { email: true } }, staff: { select: { name: true } } },
      orderBy: { createdAt: "asc" },
    }),
    db.invite.findMany({
      where: { tenantId, acceptedAt: null, expiresAt: { gt: new Date() } },
      orderBy: { createdAt: "desc" },
    }),
    db.staff.findMany({
      where: { userId: tenantId, isActive: true, membership: null },
      select: { id: true, name: true, role: true },
      orderBy: { name: "asc" },
    }),
  ]);
  const staffName = new Map(staff.map((s) => [s.id, s.name]));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Достъп</h1>
        <p className="text-sm text-fg-muted">Кой може да влиза в StockLine и какво вижда.</p>
      </div>

      <section>
        <h2 className="mb-3 text-base font-semibold">Хора с достъп ({members.length + 1})</h2>
        <ul className="stagger flex flex-col gap-3">
          <li className="rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
            <p className="text-base font-medium break-all">{owner?.email}</p>
            <p className="mt-0.5 text-sm text-fg-muted">{ROLE_LABELS.owner}</p>
          </li>
          {members.map((m) => {
            const manageable = canAssign.includes(m.role as Role);
            return (
              <li key={m.id} className="rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
                <p className="text-base font-medium break-all">{m.staff?.name ?? m.user.email}</p>
                <p className="mt-0.5 text-sm text-fg-muted break-all">
                  {m.staff ? `${m.user.email} · ` : ""}
                  {ROLE_LABELS[m.role as Role]}
                </p>
                {manageable && (
                  <div className="mt-3 flex flex-col gap-2 sm:flex-row">
                    <form action={changeRole.bind(null, m.id)} className="flex flex-1 gap-2">
                      <Select name="role" defaultValue={m.role} aria-label="Роля" className="flex-1">
                        {canAssign.map((r) => (
                          <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                        ))}
                      </Select>
                      <button type="submit" className="min-h-11 rounded-full border border-border bg-white px-4 text-sm font-medium hover:bg-card-alt">
                        Смени
                      </button>
                    </form>
                    <form action={removeMember.bind(null, m.id)}>
                      <button type="submit" className="min-h-11 w-full rounded-full px-4 text-sm font-medium text-brick hover:bg-brick/10">
                        Премахни достъпа
                      </button>
                    </form>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {canAssign.length > 0 && (
        <section className="rounded-2xl border border-border bg-card p-4 shadow-sm">
          <h2 className="text-base font-semibold">Покани човек</h2>
          <p className="mt-1 text-sm text-fg-muted">
            Създава се линк, валиден 7 дни. Изпратете го по Вайбър или имейл — човекът сам си задава парола.
          </p>
          <ActionForm action={createInvite} className="mt-4 flex flex-col gap-4">
            <div>
              <Label>Роля</Label>
              <Select name="role" defaultValue={canAssign.includes("staff") ? "staff" : canAssign[0]} required>
                {canAssign.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]} — {ROLE_HINTS[r]}
                  </option>
                ))}
              </Select>
            </div>
            {staff.length > 0 && (
              <div>
                <Label>Свържи със служител (по избор)</Label>
                <Select name="staffId" defaultValue="">
                  <option value="">— Без връзка —</option>
                  {staff.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.role})
                    </option>
                  ))}
                </Select>
                <p className="mt-1 text-sm text-fg-muted">Нужно за графика и отчитането на работното време.</p>
              </div>
            )}
            <PrimaryButton type="submit" className="w-full">Създай покана</PrimaryButton>
          </ActionForm>
        </section>
      )}

      {invites.length > 0 && (
        <section>
          <h2 className="mb-3 text-base font-semibold">Чакащи покани</h2>
          <ul className="flex flex-col gap-3">
            {invites.map((inv) => (
              <li key={inv.id} className="rounded-2xl border border-border bg-card px-4 py-3 shadow-sm">
                <p className="text-base font-medium">
                  {ROLE_LABELS[inv.role as Role]}
                  {inv.staffId && staffName.get(inv.staffId) ? ` · ${staffName.get(inv.staffId)}` : ""}
                </p>
                <p className="mt-0.5 text-sm text-fg-muted">Валидна до {fmtDate(inv.expiresAt)}</p>
                <div className="mt-3">
                  <CopyLinkButton url={`${base}/invite/${inv.token}`} />
                </div>
                <form action={revokeInvite.bind(null, inv.id)} className="mt-2">
                  <button type="submit" className="min-h-11 w-full rounded-full px-4 text-sm font-medium text-brick hover:bg-brick/10">
                    Откажи поканата
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}

      <p className="text-sm text-fg-muted">
        Какво са правили хората: <Link href="/activity" className="font-medium text-terracotta hover:underline">Активност</Link>
      </p>
    </div>
  );
}
