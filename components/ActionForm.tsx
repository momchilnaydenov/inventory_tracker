"use client";

import { useActionState, type ReactNode } from "react";

export type ActionState = { error?: string } | null;

/**
 * A <form> wired to a server action that may return { error }.
 * The error is shown (in Bulgarian) above the form content.
 */
export function ActionForm({
  action,
  className,
  children,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  className?: string;
  children: ReactNode;
}) {
  const [state, formAction] = useActionState(action, null);
  return (
    <form action={formAction} className={className}>
      {state?.error && (
        <p role="alert" className="rounded-xl border border-brick/40 bg-brick/10 px-3 py-2 text-sm text-brick">
          {state.error}
        </p>
      )}
      {children}
    </form>
  );
}

/**
 * Delete button with a confirm step (window.confirm). The server action may
 * return { error } (e.g. when the row is still referenced); it is shown above the button.
 */
export function ConfirmDeleteForm({
  action,
  confirmText,
  label,
}: {
  action: (prev: ActionState, formData: FormData) => Promise<ActionState>;
  confirmText: string;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(action, null);
  return (
    <form
      action={formAction}
      onSubmit={(e) => {
        if (!window.confirm(confirmText)) e.preventDefault();
      }}
    >
      {state?.error && (
        <p role="alert" className="mb-3 rounded-xl border border-brick/40 bg-brick/10 px-3 py-2 text-sm text-brick">
          {state.error}
        </p>
      )}
      <button
        type="submit"
        disabled={pending}
        className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-brick px-5 py-2.5 text-sm font-medium text-white shadow-sm transition-colors hover:bg-brick-dark disabled:opacity-50"
      >
        {label}
      </button>
    </form>
  );
}
