"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Camera, ImagePlus, Loader2, X, RotateCcw } from "lucide-react";
import { submitStockCounts } from "../actions";

type Ingredient = { id: string; name: string; unit: string; currentQuantity: number };
type Item = { ingredientId: string; name: string; quantity: number; unit: string; confidence: "high" | "medium" | "low"; note: string };
type Result = { items: Item[]; summary: string };
type Photo = { file: File; url: string };

const MAX_PHOTOS = 4;
const MAX_EDGE = 1568; // larger images are scaled down by the model anyway

const CONFIDENCE = {
  high: { label: "Сигурно", cls: "bg-sage/15 text-sage-dark" },
  medium: { label: "Приблизително", cls: "bg-amber/20 text-amber-dark" },
  low: { label: "Несигурно — проверете", cls: "bg-brick/10 text-brick" },
} as const;

/** Shrinks a phone photo (often 4-12 MB) to a JPEG the server and model handle quickly. */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("toBlob failed"))), "image/jpeg", 0.85),
  );
}

function fmt(n: number) {
  return String(Math.round(n * 100) / 100);
}

export function PhotoCount({ ingredients }: { ingredients: Ingredient[] }) {
  const byId = new Map(ingredients.map((i) => [i.id, i]));
  const input = useRef<HTMLInputElement>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [included, setIncluded] = useState<Record<string, boolean>>({});

  function addFiles(list: FileList | null) {
    if (!list) return;
    const next = [...photos];
    for (const f of Array.from(list)) {
      if (next.length >= MAX_PHOTOS) break;
      if (f.type.startsWith("image/")) next.push({ file: f, url: URL.createObjectURL(f) });
    }
    setPhotos(next);
    setError(list.length + photos.length > MAX_PHOTOS ? `Най-много ${MAX_PHOTOS} снимки наведнъж.` : null);
  }

  function removePhoto(n: number) {
    URL.revokeObjectURL(photos[n].url);
    setPhotos(photos.filter((_, i) => i !== n));
  }

  async function analyze() {
    setBusy(true);
    setError(null);
    try {
      const fd = new FormData();
      for (const p of photos) fd.append("photo", await shrink(p.file), "photo.jpg");
      const res = await fetch("/stock/photo/analyze", { method: "POST", body: fd });
      const data = await res.json().catch(() => ({ error: "Неочакван отговор от сървъра." }));
      if (!res.ok) throw new Error(data.error ?? "Разпознаването не успя.");
      const r = data as Result;
      setResult(r);
      // Pre-tick confident matches; low-confidence ones need a deliberate tick.
      setIncluded(Object.fromEntries(r.items.filter((it) => it.ingredientId).map((it) => [it.ingredientId, it.confidence !== "low"])));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Разпознаването не успя.");
    } finally {
      setBusy(false);
    }
  }

  function reset() {
    photos.forEach((p) => URL.revokeObjectURL(p.url));
    setPhotos([]);
    setResult(null);
    setError(null);
  }

  // ── Results ────────────────────────────────────────────────
  if (result) {
    const matched = result.items.filter((it) => it.ingredientId && byId.has(it.ingredientId));
    const unknown = result.items.filter((it) => !it.ingredientId);
    const count = matched.filter((it) => included[it.ingredientId]).length;

    return (
      <div className="space-y-5">
        <p className="rounded-2xl border border-border bg-card-alt px-4 py-3 text-base">{result.summary}</p>

        {matched.length === 0 ? (
          <p className="text-base text-fg-muted">Не разпознахме съставки от списъка ви. Опитайте с по-близки снимки.</p>
        ) : (
          <form
            action={submitStockCounts}
            onSubmit={(e) => {
              if (!window.confirm(`Запази ${count} ${count === 1 ? "наличност" : "наличности"}?`)) e.preventDefault();
            }}
            className="space-y-3"
          >
            <p className="text-sm text-fg-muted">Проверете числата и махнете отметката там, където не сте сигурни.</p>
            <ul className="stagger flex flex-col gap-3">
              {matched.map((it) => {
                const ing = byId.get(it.ingredientId)!;
                const on = !!included[it.ingredientId];
                const conf = CONFIDENCE[it.confidence];
                return (
                  <li key={it.ingredientId} className={`rounded-2xl border border-border bg-card px-4 py-3 shadow-sm ${on ? "" : "opacity-60"}`}>
                    <div className="flex items-start gap-3">
                      <input
                        type="checkbox"
                        checked={on}
                        onChange={(e) => setIncluded({ ...included, [it.ingredientId]: e.target.checked })}
                        aria-label={`Включи ${ing.name}`}
                        className="mt-1 h-5 w-5 shrink-0 accent-terracotta"
                      />
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="text-base font-medium">{ing.name}</p>
                          <span className={`rounded-full px-2 py-0.5 text-xs font-semibold ${conf.cls}`}>{conf.label}</span>
                        </div>
                        {it.note && <p className="mt-1 text-sm text-fg-muted">{it.note}</p>}
                        <div className="mt-2 flex items-center gap-2">
                          <input
                            type="number"
                            inputMode="decimal"
                            step="any"
                            min="0"
                            name={`qty_${it.ingredientId}`}
                            defaultValue={fmt(it.quantity)}
                            disabled={!on}
                            aria-label={`Количество ${ing.name}`}
                            className="h-11 w-28 rounded-xl border border-border bg-white px-3 text-right text-base"
                          />
                          <span className="text-base text-fg-muted">{ing.unit}</span>
                          <span className="ml-auto text-sm text-fg-muted">преди: {fmt(ing.currentQuantity)}</span>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
            <button
              type="submit"
              disabled={count === 0}
              className="min-h-12 w-full rounded-full bg-terracotta px-5 text-base font-semibold text-white hover:bg-terracotta-dark disabled:opacity-50"
            >
              Запази {count} {count === 1 ? "наличност" : "наличности"}
            </button>
          </form>
        )}

        {unknown.length > 0 && (
          <section className="rounded-2xl border border-dashed border-border bg-card-alt px-4 py-3">
            <h2 className="text-base font-semibold">Видяхме, но ги няма в списъка</h2>
            <ul className="mt-2 flex flex-col gap-1 text-base">
              {unknown.map((it, n) => (
                <li key={n}>
                  {it.name} — ~{fmt(it.quantity)} {it.unit}
                </li>
              ))}
            </ul>
            <Link href="/ingredients/new" className="mt-2 inline-flex min-h-11 items-center font-medium text-terracotta">
              Добави съставка →
            </Link>
          </section>
        )}

        <button type="button" onClick={reset} className="inline-flex min-h-11 items-center gap-2 text-base font-medium text-fg-muted hover:text-fg">
          <RotateCcw className="h-4 w-4" /> Нови снимки
        </button>
      </div>
    );
  }

  // ── Taking photos ──────────────────────────────────────────
  return (
    <div className="space-y-5">
      <input
        ref={input}
        type="file"
        accept="image/*"
        capture="environment"
        multiple
        className="hidden"
        onChange={(e) => {
          addFiles(e.target.files);
          e.target.value = "";
        }}
      />

      {photos.length === 0 ? (
        <button
          type="button"
          onClick={() => input.current?.click()}
          className="flex min-h-48 w-full flex-col items-center justify-center gap-3 rounded-3xl border-2 border-dashed border-terracotta/40 bg-terracotta/5 px-6 text-terracotta hover:bg-terracotta/10"
        >
          <Camera className="h-12 w-12" />
          <span className="text-lg font-semibold">Снимай склада</span>
          <span className="text-sm text-fg-muted">Рафтове, хладилници, фризери — до {MAX_PHOTOS} снимки</span>
        </button>
      ) : (
        <div className="grid grid-cols-2 gap-3">
          {photos.map((p, n) => (
            <div key={p.url} className="relative aspect-[3/4] overflow-hidden rounded-2xl border border-border bg-card-alt">
              {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
              <img src={p.url} alt={`Снимка ${n + 1}`} className="h-full w-full object-cover" />
              {!busy && (
                <button
                  type="button"
                  onClick={() => removePhoto(n)}
                  aria-label={`Махни снимка ${n + 1}`}
                  className="absolute top-2 right-2 flex h-11 w-11 items-center justify-center rounded-full bg-black/55 text-white"
                >
                  <X className="h-5 w-5" />
                </button>
              )}
            </div>
          ))}
          {photos.length < MAX_PHOTOS && !busy && (
            <button
              type="button"
              onClick={() => input.current?.click()}
              className="flex aspect-[3/4] flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-border text-fg-muted hover:text-fg"
            >
              <ImagePlus className="h-8 w-8" />
              <span className="text-sm font-medium">Още снимка</span>
            </button>
          )}
        </div>
      )}

      {error && <p role="alert" className="rounded-xl border border-brick/40 bg-brick/10 px-3 py-2 text-base text-brick">{error}</p>}

      {photos.length > 0 && (
        <button
          type="button"
          onClick={analyze}
          disabled={busy}
          className="inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-full bg-terracotta px-5 text-base font-semibold text-white hover:bg-terracotta-dark disabled:opacity-70"
        >
          {busy ? (
            <>
              <Loader2 className="h-5 w-5 animate-spin" /> Разпознаване… до минута
            </>
          ) : (
            `Разпознай ${photos.length === 1 ? "снимката" : `${photos.length} снимки`}`
          )}
        </button>
      )}

      <p className="text-sm text-fg-muted">
        Съвет: снимайте отблизо, с етикетите към камерата. Нищо не се записва, докато не потвърдите числата.
      </p>
    </div>
  );
}
