"use client";

import { useRef, useState } from "react";

/**
 * Wraps the stock-count form: before submitting, shows a confirm dialog with
 * the number of inputs that actually have a value.
 */
export function StockCountForm({
  action,
  children,
}: {
  action: (formData: FormData) => void | Promise<void>;
  children: React.ReactNode;
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const confirmedRef = useRef(false);
  const [count, setCount] = useState<number | null>(null);
  const [empty, setEmpty] = useState(false);

  function countFilled(): number {
    const form = formRef.current;
    if (!form) return 0;
    let n = 0;
    form.querySelectorAll<HTMLInputElement>('input[name^="qty_"]').forEach((el) => {
      if (el.value.trim() !== "") n++;
    });
    return n;
  }

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    if (confirmedRef.current) {
      confirmedRef.current = false;
      return;
    }
    e.preventDefault();
    const n = countFilled();
    if (n === 0) {
      setEmpty(true);
      return;
    }
    setEmpty(false);
    setCount(n);
  }

  function confirm() {
    setCount(null);
    confirmedRef.current = true;
    formRef.current?.requestSubmit();
  }

  return (
    <>
      <form ref={formRef} action={action} onSubmit={onSubmit}>
        {children}
        {empty && (
          <p className="mt-3 text-center text-sm text-brick">Няма въведени количества.</p>
        )}
      </form>

      {count !== null && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
        >
          <div className="w-full max-w-sm rounded-2xl bg-card p-5 shadow-xl">
            <p className="text-base font-semibold">Запази {count} променени наличности?</p>
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setCount(null)}
                className="min-h-11 flex-1 rounded-full border border-border bg-card px-4 text-base font-medium"
              >
                Отказ
              </button>
              <button
                type="button"
                onClick={confirm}
                className="min-h-11 flex-1 rounded-full bg-terracotta px-4 text-base font-semibold text-white"
              >
                Потвърди
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
