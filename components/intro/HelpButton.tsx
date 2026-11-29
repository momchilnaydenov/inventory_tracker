"use client";

import { HelpCircle } from "lucide-react";
import { openIntro } from "./events";

/** "?" button that reopens the walkthrough. */
export function HelpButton({ withLabel = false }: { withLabel?: boolean }) {
  return withLabel ? (
    <button
      type="button"
      onClick={openIntro}
      className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-fg-muted transition-colors hover:bg-white hover:text-fg"
    >
      <HelpCircle className="h-5 w-5" />
      Как работи StockLine
    </button>
  ) : (
    <button
      type="button"
      onClick={openIntro}
      aria-label="Как работи StockLine"
      className="flex h-11 w-11 items-center justify-center rounded-full text-fg-muted hover:bg-card-alt hover:text-fg"
    >
      <HelpCircle className="h-5 w-5" />
    </button>
  );
}
