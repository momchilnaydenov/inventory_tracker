"use client";

import { useActionState } from "react";
import { acceptInvite, type AcceptState } from "./actions";
import { Input, Label, PrimaryButton } from "@/components/ui";

export function AcceptForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState<AcceptState, FormData>(acceptInvite.bind(null, token), {});
  return (
    <form action={formAction} className="flex flex-col gap-5">
      <div>
        <Label>Имейл</Label>
        <Input type="email" name="email" autoComplete="email" required />
      </div>
      <div>
        <Label>Парола</Label>
        <Input type="password" name="password" autoComplete="new-password" required minLength={6} />
      </div>
      {state.error && <p role="alert" className="text-base text-brick">{state.error}</p>}
      <PrimaryButton type="submit" disabled={pending} className="mt-2 w-full">
        {pending ? "Създаване…" : "Създай акаунт и влез"}
      </PrimaryButton>
    </form>
  );
}
