"use client";

import { FileText } from "lucide-react";
import { useState, useRef } from "react";
import Papa from "papaparse";
import { importIngredients, type ImportRow, type ImportResult } from "./actions";

const EXPECTED_HEADERS = ["Наименование", "Единица", "Категория", "Наличност", "Пар"];

export function ImportClient() {
  const fileRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<ImportRow[] | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [result, setResult] = useState<ImportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setResult(null);
    setError(null);

    Papa.parse(file, {
      header: true,
      skipEmptyLines: true,
      complete: (results) => {
        const hdrs = results.meta.fields ?? [];
        setHeaders(hdrs);

        // Auto-map
        const autoMap: Record<string, string> = {};
        for (const expected of EXPECTED_HEADERS) {
          const match = hdrs.find(
            (h) => h.toLowerCase().trim() === expected.toLowerCase().trim()
          );
          if (match) autoMap[expected] = match;
        }
        setMapping(autoMap);
        setRows(results.data as ImportRow[]);
      },
      error: () => setError("Грешка при четене на файла"),
    });
  }

  function buildRows(): ImportRow[] {
    if (!rows) return [];
    return rows.map((rawRow: unknown) => {
      const row = rawRow as Record<string, string>;
      return {
        name: row[mapping["Наименование"] ?? ""] ?? "",
        unit: row[mapping["Единица"] ?? ""] ?? "",
        category: row[mapping["Категория"] ?? ""] ?? "",
        stock: parseFloat(row[mapping["Наличност"] ?? ""] ?? ""),
        par: parseFloat(row[mapping["Пар"] ?? ""] ?? ""),
      };
    });
  }

  async function handleImport() {
    setLoading(true);
    setError(null);
    try {
      const importRows = buildRows();
      const res = await importIngredients(importRows);
      setResult(res);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Грешка при импорт");
    } finally {
      setLoading(false);
    }
  }

  const preview = buildRows().slice(0, 5);

  return (
    <div className="mt-5">
      <div className="rounded-2xl border-2 border-dashed border-border bg-card p-6 text-center">
        <FileText className="mx-auto h-8 w-8 text-fg-muted" />
        <p className="mt-2 text-sm font-medium">Изберете CSV файл</p>
        <p className="mt-1 text-sm text-fg-muted">
          Очаквани колони: {EXPECTED_HEADERS.join(", ")}
        </p>
        <input
          ref={fileRef}
          type="file"
          accept=".csv"
          onChange={handleFile}
          className="hidden"
        />
        <button
          type="button"
          onClick={() => fileRef.current?.click()}
          className="mt-4 rounded-full border border-border bg-white px-5 py-2 text-sm font-medium hover:bg-card-alt"
        >
          Избери файл
        </button>
      </div>

      {error && (
        <div className="mt-3 rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-700">
          {error}
        </div>
      )}

      {rows && rows.length > 0 && !result && (
        <div className="mt-5">
          <h2 className="text-base font-semibold">Съпоставяне на колони</h2>
          <div className="mt-3 grid gap-3">
            {EXPECTED_HEADERS.map((expected) => (
              <div key={expected} className="flex items-center gap-3">
                <span className="w-28 shrink-0 text-sm font-medium">{expected}</span>
                <select
                  value={mapping[expected] ?? ""}
                  onChange={(e) => setMapping((m) => ({ ...m, [expected]: e.target.value }))}
                  className="flex-1 rounded-xl border border-border bg-white px-3 py-2 text-sm focus:outline-none"
                >
                  <option value="">— изберете —</option>
                  {headers.map((h) => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>

          {preview.length > 0 && (
            <div className="mt-5">
              <h2 className="text-base font-semibold text-fg-muted">Преглед (5 реда)</h2>
              <div className="mt-2 overflow-x-auto rounded-xl border border-border bg-card">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border text-left text-fg-muted">
                      {EXPECTED_HEADERS.map((h) => (
                        <th key={h} className="px-3 py-2">{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {preview.map((r, i) => (
                      <tr key={i} className="border-b border-border last:border-0">
                        <td className="px-3 py-2">{r.name}</td>
                        <td className="px-3 py-2">{r.unit}</td>
                        <td className="px-3 py-2">{r.category}</td>
                        <td className="px-3 py-2">{isNaN(r.stock) ? "—" : r.stock}</td>
                        <td className="px-3 py-2">{isNaN(r.par) ? "—" : r.par}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <button
            type="button"
            onClick={handleImport}
            disabled={loading}
            className="mt-5 w-full rounded-full bg-terracotta py-3 text-sm font-semibold text-white shadow disabled:opacity-50"
          >
            {loading ? "Импортиране…" : `Импортирай ${rows.length} реда`}
          </button>
        </div>
      )}

      {result && (
        <div className="mt-5 rounded-2xl border border-border bg-card p-5 shadow-sm">
          <h2 className="font-semibold">Резултат от импорта</h2>
          <div className="mt-3 grid grid-cols-3 gap-3 text-center">
            <div className="rounded-xl bg-green-50 p-3">
              <p className="text-2xl font-bold text-green-700">{result.created}</p>
              <p className="text-sm text-green-600">Създадени</p>
            </div>
            <div className="rounded-xl bg-amber-50 p-3">
              <p className="text-2xl font-bold text-amber-700">{result.updated}</p>
              <p className="text-sm text-amber-600">Обновени</p>
            </div>
            <div className="rounded-xl bg-gray-50 p-3">
              <p className="text-2xl font-bold text-gray-600">{result.skipped}</p>
              <p className="text-sm text-gray-500">Пропуснати</p>
            </div>
          </div>
          {result.errors.length > 0 && (
            <ul className="mt-3 text-sm text-brick">
              {result.errors.map((e, i) => <li key={i}>{e}</li>)}
            </ul>
          )}
          <button
            type="button"
            onClick={() => { setRows(null); setResult(null); if (fileRef.current) fileRef.current.value = ""; }}
            className="mt-4 w-full rounded-full border border-border bg-white py-2.5 text-sm font-medium hover:bg-card-alt"
          >
            Импортирай друг файл
          </button>
        </div>
      )}
    </div>
  );
}
