"use client";

import { useActionState } from "react";
import { demoLoginAction } from "@/lib/onboarding/actions";
import { SecondaryButton } from "@/components/ui";

export function DemoLoginButton() {
  const [state, action, pending] = useActionState(demoLoginAction, {});
  return (
    <form action={action} className="mt-4">
      <SecondaryButton type="submit" disabled={pending} className="w-full">
        {pending ? "Зареждане…" : "Опитай с демо данни"}
      </SecondaryButton>
      {state.error && <p className="mt-2 text-center text-sm text-brick">{state.error}</p>}
    </form>
  );
}
