import { redirect } from "next/navigation";
import { getSessionUserId } from "@/lib/auth";
import { db } from "@/lib/db";
import { updateBusinessSettings, signOutAction } from "./actions";
import { Input, Label, PrimaryButton, DangerButton } from "@/components/ui";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { PageTransition } from "@/components/PageTransition";
import { PasswordForm } from "./PasswordForm";

export default async function SettingsPage() {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");

  const user = await db.user.findUnique({
    where: { id: userId },
    select: { email: true, businessName: true, currency: true },
  });
  if (!user) redirect("/login");

  return (
    <PageTransition>
      <h1 className="text-xl font-semibold">Настройки</h1>

      {/* Language Preference */}
      <div className="mt-5 rounded-2xl border border-border bg-card p-4 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-sm font-semibold">Език на приложението / Language</h2>
          <p className="text-xs text-fg-muted mt-0.5">Изберете предпочитан език / Select interface language</p>
        </div>
        <LanguageSwitcher />
      </div>

      {/* Business */}
      <form action={updateBusinessSettings} className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-sm flex flex-col gap-4">
        <h2 className="text-sm font-semibold">Обект</h2>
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

      {/* Account */}
      <div className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Акаунт</h2>
        <div className="mt-3">
          <Label>Имейл</Label>
          <p className="mt-1 rounded-xl border border-border bg-card-alt px-3.5 py-2.5 text-sm text-fg-muted">
            {user.email}
          </p>
        </div>
      </div>

      {/* Change password */}
      <div className="mt-4 rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-sm font-semibold">Смяна на парола</h2>
        <PasswordForm />
      </div>

      {/* Sign out */}
      <div className="mt-4 pb-4">
        <form action={signOutAction}>
          <DangerButton type="submit" className="w-full">Изход</DangerButton>
        </form>
      </div>
    </PageTransition>
  );
}

