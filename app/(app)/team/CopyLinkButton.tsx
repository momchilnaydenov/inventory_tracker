"use client";

import { useState } from "react";
import { Copy, Check, Share2 } from "lucide-react";

export function CopyLinkButton({ url }: { url: string }) {
  const [copied, setCopied] = useState(false);
  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  return (
    <div className="flex gap-2">
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
          } catch {
            window.prompt("Копирайте линка:", url);
          }
        }}
        className="inline-flex min-h-11 flex-1 items-center justify-center gap-2 rounded-full border border-border bg-white px-4 text-sm font-medium hover:bg-card-alt"
      >
        {copied ? <Check className="h-4 w-4 text-sage" /> : <Copy className="h-4 w-4" />}
        {copied ? "Копирано" : "Копирай линка"}
      </button>
      {canShare && (
        <button
          type="button"
          aria-label="Сподели линка"
          onClick={() => navigator.share({ title: "Покана за StockLine", url }).catch(() => {})}
          className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-border bg-white hover:bg-card-alt"
        >
          <Share2 className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
