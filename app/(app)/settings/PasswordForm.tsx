"use client";

import { useActionState } from "react";
import { changePassword } from "./actions";
import { Input, Label, PrimaryButton } from "@/components/ui";

export function PasswordForm() {
  const [state, formAction, pending] = useActionState<
    { error?: string; success?: boolean },
    FormData
  >(
    async (_prev, formData) => {
      const result = await changePassword(formData);
      if (!result.error) return { success: true };
      return { error: result.error };
    },
    {}
  );

  return (
    <form action={formAction} className="mt-3 flex flex-col gap-4">
      <div>
        <Label>Текуща парола</Label>
        <Input type="password" name="currentPassword" required />
      </div>
      <div>
        <Label>Нова парола</Label>
        <Input type="password" name="newPassword" required minLength={6} />
      </div>
      {state.error && <p className="text-sm text-brick">{state.error}</p>}
      {state.success && <p className="text-sm text-sage-dark">Паролата е сменена успешно!</p>}
      <PrimaryButton type="submit" disabled={pending} className="w-full">
        {pending ? "Запазване…" : "Смени паролата"}
      </PrimaryButton>
    </form>
  );
}
