"use client";

import { useActionState, useState, useTransition } from "react";
import { loginAction, quickBypassLoginAction } from "./actions";
import { Input, Label, PrimaryButton } from "@/components/ui";

export function LoginForm() {
  const [state, formAction, pending] = useActionState(loginAction, {});
  const [clickCount, setClickCount] = useState(0);
  const [isBypassing, startTransition] = useTransition();

  const handleTripleClick = () => {
    const next = clickCount + 1;
    if (next >= 3) {
      startTransition(async () => {
        await quickBypassLoginAction();
      });
    } else {
      setClickCount(next);
    }
  };

  return (
    <div className="flex flex-col gap-4">
      <div
        className="cursor-pointer select-none rounded-lg p-2 -mx-2 hover:bg-terracotta/5 transition-colors"
        onClick={handleTripleClick}
        title="Кликнете 3 пъти за бърз вход"
      >
        <div className="flex items-center justify-between">
          <p className="text-2xl font-semibold tracking-tight text-terracotta">🍽️ Инвентар</p>
          {clickCount > 0 && clickCount < 3 && (
            <span className="text-xs font-medium bg-terracotta/10 text-terracotta px-2 py-0.5 rounded-full animate-pulse">
              {3 - clickCount} още {3 - clickCount === 1 ? "щракване" : "щраквания"}
            </span>
          )}
        </div>
        <p className="mt-1 text-sm text-fg-muted">
          Влезте в акаунта си <span className="text-xs opacity-75">(или кликнете 3 пъти тук)</span>
        </p>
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
        <PrimaryButton type="submit" disabled={pending || isBypassing} className="mt-2 w-full">
          {pending || isBypassing ? "Влизане…" : "Влез"}
        </PrimaryButton>
      </form>
    </div>
  );
}

