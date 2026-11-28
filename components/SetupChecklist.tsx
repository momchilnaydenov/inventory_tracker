"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Circle, X } from "lucide-react";

export type SetupChecklistItem = { key: string; label: string; done: boolean; step: number };

const KEY = "stockline_setup_dismissed";

export function SetupChecklist({ items, completed }: { items: SetupChecklistItem[]; completed: boolean }) {
  const [dismissed, setDismissed] = useState(false);
  useEffect(() => {
    try {
      if (localStorage.getItem(KEY) === "1") setDismissed(true);
    } catch {}
  }, []);

  const doneCount = items.filter((i) => i.done).length;
  const coreDone = items.slice(0, 4).every((i) => i.done);
  if (dismissed || doneCount === items.length || (completed && coreDone)) return null;

  return (
    <div className="mb-6 rounded-2xl border border-terracotta/30 bg-terracotta/5 p-4">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="text-base font-semibold">Настройка: {doneCount} от {items.length}</p>
          <div className="mt-2 h-1.5 w-40 overflow-hidden rounded-full bg-border">
            <div className="h-full bg-terracotta" style={{ width: `${(doneCount / items.length) * 100}%` }} />
          </div>
        </div>
        <button
          type="button"
          aria-label="Скрий"
          onClick={() => {
            setDismissed(true);
            try {
              localStorage.setItem(KEY, "1");
            } catch {}
          }}
          className="-mr-2 -mt-2 min-h-11 min-w-11 text-lg text-fg-muted hover:text-fg"
        >
          <X className="mx-auto h-5 w-5" />
        </button>
      </div>
      <ul className="mt-3 grid grid-cols-1 gap-1 sm:grid-cols-2">
        {items.map((i) => (
          <li key={i.key}>
            <Link
              href={`/onboarding?step=${i.step}`}
              className="flex min-h-11 items-center gap-2 rounded-lg px-1 text-base hover:bg-white/60"
            >
              {i.done ? <CheckCircle2 className="h-5 w-5 shrink-0 text-sage" /> : <Circle className="h-5 w-5 shrink-0 text-fg-muted" />}
              <span className={i.done ? "text-fg-muted line-through" : "font-medium"}>{i.label}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
