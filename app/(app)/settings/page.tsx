import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { getSession } from "@/lib/auth";
import { db } from "@/lib/db";
import { canUseArea, ROLE_LABELS } from "@/lib/permissions";
import { PushToggle } from "./PushToggle";
import { saveNotificationPrefs } from "./notifications-actions";
import { updateBusinessSettings, signOutAction } from "./actions";
import { Input, Label, PrimaryButton, SecondaryButton, DangerButton, Select } from "@/components/ui";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { PageTransition } from "@/components/PageTransition";
import { PasswordForm } from "./PasswordForm";

export default async function SettingsPage() {
  const session = await getSession();
  if (!session) redirect("/login");

  const [restaurant, me] = await Promise.all([
    db.user.findUnique({ where: { id: session.tenantId }, select: { businessName: true, currency: true } }),
    db.user.findUnique({
      where: { id: session.personId },
      select: { email: true, notifyPush: true, quietFromHour: true, quietToHour: true, _count: { select: { pushSubscriptions: true } } },
    }),
  ]);
  if (!restaurant || !me) redirect("/login");
  const user = { ...restaurant, email: me.email };
  const hours = Array.from({ length: 24 }, (_, h) => h);
  const links = [
    canUseArea(session.role, "team") && { href: "/team", label: "Достъп и екип", hint: "Покани хора, роли" },
    canUseArea(session.role, "activity") && { href: "/activity", label: "Активност", hint: "Кой какво е направил" },
    canUseArea(session.role, "alerts") && { href: "/alerts", label: "Известия", hint: "Какво изисква внимание" },
  ].filter(Boolean) as { href: string; label: string; hint: string }[];

  return (
    <PageTransition>
      <div className="space-y-4">
      <h1 className="text-xl font-semibold">Настройки</h1>

      {/* Language Preference */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">Език / Language</h2>
                  </div>
        <LanguageSwitcher />
      </div>

      {links.length > 0 && (
        <nav className="rounded-2xl border border-border bg-card shadow-sm divide-y divide-border">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="flex min-h-14 items-center gap-3 px-4 py-2 hover:bg-card-alt">
              <span className="min-w-0 flex-1">
                <span className="block text-base font-medium">{l.label}</span>
                <span className="block text-sm text-fg-muted">{l.hint}</span>
              </span>
              <ChevronRight className="h-5 w-5 text-fg-muted" />
            </Link>
          ))}
        </nav>
      )}

      {/* Phone notifications (only roles that receive alerts) */}
      {canUseArea(session.role, "alerts") && (
      <section id="notifications" className="scroll-mt-20 rounded-2xl border border-border bg-card p-4 shadow-sm flex flex-col gap-4">
        <div>
          <h2 className="text-base font-semibold">Известия на телефона</h2>
          <p className="mt-1 text-sm text-fg-muted">
            Когато нещо свършва, фактура чака или заплатите закъсняват.
            {me._count.pushSubscriptions > 0 && ` Включени на ${me._count.pushSubscriptions} устройства.`}
          </p>
        </div>
        <PushToggle vapidPublicKey={process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY ?? null} />
        <form action={saveNotificationPrefs} className="flex flex-col gap-3 border-t border-border pt-4">
          <label className="flex min-h-11 items-center gap-3 text-base">
            <input type="checkbox" name="notifyPush" defaultChecked={me.notifyPush} className="h-5 w-5 accent-terracotta" />
            Изпращай известия
          </label>
          <div>
            <Label>Тихи часове (без известия)</Label>
            <div className="flex items-center gap-2">
              <Select name="quietFrom" defaultValue={me.quietFromHour ?? ""} aria-label="От час" className="flex-1">
                <option value="">Няма</option>
                {hours.map((h) => <option key={h} value={h}>от {String(h).padStart(2, "0")}:00</option>)}
              </Select>
              <Select name="quietTo" defaultValue={me.quietToHour ?? ""} aria-label="До час" className="flex-1">
                <option value="">Няма</option>
                {hours.map((h) => <option key={h} value={h}>до {String(h).padStart(2, "0")}:00</option>)}
              </Select>
            </div>
          </div>
          <SecondaryButton type="submit" className="w-full">Запази</SecondaryButton>
        </form>
      </section>
      )}

      {/* Business */}
      {canUseArea(session.role, "restaurant") && (
      <form action={updateBusinessSettings} className="rounded-2xl border border-border bg-card p-4 shadow-sm flex flex-col gap-4">
        <h2 className="text-base font-semibold">Обект</h2>
        <div>
          <Label>Название</Label>
          <Input type="text" name="businessName" defaultValue={user.businessName} required />
        </div>
        <div>
          <Label>Валута</Label>
          <Input type="text" name="currency" defaultValue={user.currency} />
        </div>
        <PrimaryButton type="submit" className="w-full">Запази</PrimaryButton>
      </form>
      )}

      {/* Account */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-base font-semibold">Акаунт</h2>
        <p className="mt-1 text-sm text-fg-muted">
          {restaurant.businessName} · {ROLE_LABELS[session.role]}
        </p>
        <div className="mt-3">
          <Label>Имейл</Label>
          <p className="mt-1 rounded-xl border border-border bg-card-alt px-4 py-2.5 text-base text-fg-muted">
            {user.email}
          </p>
        </div>
      </div>

      {/* Change password */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-base font-semibold">Смяна на парола</h2>
        <PasswordForm />
      </div>

      {/* Sign out */}
      <div className="pb-4">
        <form action={signOutAction}>
          <DangerButton type="submit" className="w-full">Изход</DangerButton>
        </form>
      </div>
    </div>
    </PageTransition>
  );
}

