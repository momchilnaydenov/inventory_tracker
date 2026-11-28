"use client";

import { useActionState } from "react";
import { loginAction } from "./actions";
import { Input, Label, PrimaryButton } from "@/components/ui";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, {});

  return (
    <div className="flex flex-col gap-4">
      <div>
        <p className="text-2xl font-semibold tracking-tight text-terracotta">🍽️ Инвентар</p>
        <p className="mt-1 text-sm text-fg-muted">Влезте в акаунта си</p>
      </div>

      <form action={formAction} className="mt-2 flex flex-col gap-4">
        <div>
          <Label>Имейл</Label>
          <Input type="email" name="email" autoComplete="email" required />
        </div>
        <div>
          <Label>Парола</Label>
          <Input type="password" name="password" autoComplete="current-password" required />
        </div>
        {state.error && <p className="text-sm text-brick">{state.error}</p>}
        <PrimaryButton type="submit" disabled={pending} className="mt-2 w-full">
          {pending ? "Влизане…" : "Влез"}
        </PrimaryButton>
      </form>
    </div>
  );
}
