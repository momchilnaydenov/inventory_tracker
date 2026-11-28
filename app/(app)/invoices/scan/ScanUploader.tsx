"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { PrimaryButton } from "@/components/ui";

export function ScanUploader() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit() {
    if (!file) return;
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/invoices/scan/upload", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.id) {
        setError(data.error || "Неуспешно разпознаване на файла.");
        setBusy(false);
        return;
      }
      router.push(`/invoices/scan/${data.id}`);
    } catch {
      setError("Връзката беше прекъсната. Опитайте отново.");
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <input
        ref={inputRef}
        type="file"
        accept="image/*,application/pdf"
        capture="environment"
        className="hidden"
        onChange={(e) => setFile(e.target.files?.[0] ?? null)}
      />
      <button
        type="button"
        disabled={busy}
        onClick={() => inputRef.current?.click()}
        className="flex min-h-32 flex-col items-center justify-center gap-1 rounded-2xl border-2 border-dashed border-border bg-card-alt p-6 text-center hover:border-terracotta disabled:opacity-60"
      >
        <span className="text-base font-medium">
          {file ? file.name : "Снимайте или изберете фактура"}
        </span>
        <span className="text-sm text-fg-muted">Снимка (JPG, PNG) или PDF, до 15 МБ</span>
      </button>

      {busy && (
        <div className="flex items-center gap-3 rounded-xl bg-card-alt p-3" role="status">
          <div className="h-6 w-6 shrink-0 animate-spin rounded-full border-4 border-border border-t-terracotta" />
          <p className="text-sm">Разпознаване… (първият път може да отнеме до минута)</p>
        </div>
      )}
      {error && (
        <p className="rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
          {error}
        </p>
      )}

      <PrimaryButton type="button" disabled={!file || busy} onClick={submit}>
        {busy ? "Разпознаване…" : "Сканирай"}
      </PrimaryButton>
    </div>
  );
}
