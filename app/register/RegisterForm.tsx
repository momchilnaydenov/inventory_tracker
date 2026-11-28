"use client";

import { useActionState } from "react";
import { registerAction } from "./actions";
import { Input, Label, PrimaryButton } from "@/components/ui";

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(registerAction, {});

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div>
        <Label>Име на ресторанта</Label>
        <Input type="text" name="restaurantName" autoComplete="organization" required />
      </div>
      <div>
        <Label>Имейл</Label>
        <Input type="email" name="email" autoComplete="email" required />
      </div>
      <div>
        <Label>Парола</Label>
        <Input type="password" name="password" autoComplete="new-password" required minLength={6} />
      </div>
      {state.error && <p className="text-base text-brick">{state.error}</p>}
      <PrimaryButton type="submit" disabled={pending} className="mt-2 w-full">
        {pending ? "Регистрация…" : "Създай акаунт"}
      </PrimaryButton>
    </form>
  );
}
