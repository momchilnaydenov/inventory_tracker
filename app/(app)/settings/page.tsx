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
      <div className="space-y-4">
      <h1 className="text-xl font-semibold">Настройки</h1>

      {/* Language Preference */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm flex items-center justify-between">
        <div>
          <h2 className="text-base font-semibold">Език / Language</h2>
                  </div>
        <LanguageSwitcher />
      </div>

      {/* Business */}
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

      {/* Account */}
      <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
        <h2 className="text-base font-semibold">Акаунт</h2>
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

