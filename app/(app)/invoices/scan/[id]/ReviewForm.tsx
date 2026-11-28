"use client";

import { useState, useTransition } from "react";
import { Card, Input, Label, PrimaryButton, Select } from "@/components/ui";
import { confirmScan } from "../actions";

export type InitialLine = {
  key: number;
  description: string;
  ingredientId: string;
  action: "existing" | "new" | "skip";
  unit: string;
  quantity: string;
  unitPrice: string;
};

const UNITS: { value: string; label: string }[] = [
  { value: "kg", label: "кг" },
  { value: "l", label: "л" },
  { value: "piece", label: "бр" },
  { value: "g", label: "г" },
  { value: "ml", label: "мл" },
  { value: "pack", label: "оп" },
];
const unitLabel = (u: string) => UNITS.find((x) => x.value === u)?.label ?? u;

export function ReviewForm({
  scanId,
  distributors,
  ingredients,
  initial,
  lines: initialLines,
  rawText,
}: {
  scanId: string;
  distributors: { id: string; name: string }[];
  ingredients: { id: string; name: string; unit: string }[];
  initial: { distributorId: string; vendorName: string; invoiceNumber: string; date: string };
  lines: InitialLine[];
  rawText: string;
}) {
  const [distributorId, setDistributorId] = useState(initial.distributorId || (initial.vendorName ? "" : distributors[0]?.id ?? ""));
  const [newName, setNewName] = useState(initial.vendorName);
  const [invoiceNumber, setInvoiceNumber] = useState(initial.invoiceNumber);
  const [date, setDate] = useState(initial.date);
  const [lines, setLines] = useState(initialLines);
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function update(key: number, patch: Partial<InitialLine>) {
    setLines((ls) => ls.map((l) => (l.key === key ? { ...l, ...patch } : l)));
  }

  function pick(key: number, value: string) {
    if (value === "__new") update(key, { action: "new", ingredientId: "" });
    else if (value === "__skip") update(key, { action: "skip", ingredientId: "" });
    else {
      const ing = ingredients.find((i) => i.id === value);
      update(key, { action: "existing", ingredientId: value, unit: ing?.unit ?? "piece" });
    }
  }

  const active = lines.filter((l) => l.action !== "skip");
  const total = active.reduce((s, l) => s + (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0), 0);

  function submit() {
    setError(null);
    start(async () => {
      const res = await confirmScan({
        scanId,
        distributorId,
        newDistributorName: newName,
        invoiceNumber,
        date,
        lines: lines.map((l) => ({
          action: l.action,
          ingredientId: l.ingredientId || undefined,
          name: l.description,
          unit: l.unit as never,
          quantity: Number(l.quantity) || 0,
          unitPrice: Number(l.unitPrice) || 0,
        })),
      });
      if (res?.error) setError(res.error);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      <Card>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <Label>Доставчик *</Label>
            <Select value={distributorId} onChange={(e) => setDistributorId(e.target.value)}>
              <option value="">Създай нов доставчик</option>
              {distributors.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </Select>
            {!distributorId && (
              <Input className="mt-2" placeholder="Име на новия доставчик" value={newName} onChange={(e) => setNewName(e.target.value)} />
            )}
          </div>
          <div>
            <Label>Номер на фактура</Label>
            <Input value={invoiceNumber} onChange={(e) => setInvoiceNumber(e.target.value)} />
          </div>
          <div>
            <Label>Дата</Label>
            <Input type="date" value={date} onChange={(e) => setDate(e.target.value)} />
          </div>
        </div>
      </Card>

      {lines.length === 0 && (
        <Card>
          <p className="text-sm text-fg-muted">Не бяха разпознати артикули. Опитайте с по-ясна снимка.</p>
        </Card>
      )}

      {lines.map((l) => {
        const lineTotal = (Number(l.quantity) || 0) * (Number(l.unitPrice) || 0);
        const selectValue = l.action === "existing" ? l.ingredientId : l.action === "new" ? "__new" : "__skip";
        return (
          <Card key={l.key} className={l.action === "skip" ? "opacity-60" : ""}>
            <div className="flex flex-col gap-3">
              <div>
                <Label>Артикул от фактурата</Label>
                <Input value={l.description} onChange={(e) => update(l.key, { description: e.target.value })} />
              </div>
              <div>
                <Label>Съставка</Label>
                <Select value={selectValue} onChange={(e) => pick(l.key, e.target.value)}>
                  <option value="__new">Нова съставка</option>
                  <option value="__skip">Пропусни ред</option>
                  {ingredients.map((i) => (
                    <option key={i.id} value={i.id}>
                      {i.name} ({unitLabel(i.unit)})
                    </option>
                  ))}
                </Select>
              </div>
              {l.action !== "skip" && (
                <div className="grid grid-cols-3 gap-3">
                  <div>
                    <Label>Кол.</Label>
                    <Input type="number" inputMode="decimal" step="any" min="0" value={l.quantity} onChange={(e) => update(l.key, { quantity: e.target.value })} />
                  </div>
                  <div>
                    <Label>Мярка</Label>
                    <Select value={l.unit} disabled={l.action === "existing"} onChange={(e) => update(l.key, { unit: e.target.value })}>
                      {UNITS.map((u) => (
                        <option key={u.value} value={u.value}>
                          {u.label}
                        </option>
                      ))}
                    </Select>
                  </div>
                  <div>
                    <Label>Ед. цена</Label>
                    <Input type="number" inputMode="decimal" step="any" min="0" value={l.unitPrice} onChange={(e) => update(l.key, { unitPrice: e.target.value })} />
                  </div>
                </div>
              )}
              {l.action !== "skip" && (
                <p className="text-right text-sm text-fg-muted">
                  Общо: <span className="font-semibold text-fg">{lineTotal.toFixed(2)} лв</span>
                </p>
              )}
            </div>
          </Card>
        );
      })}

      <Card>
        <div className="flex items-center justify-between">
          <span className="text-sm text-fg-muted">Обща сума ({active.length} реда)</span>
          <span className="text-lg font-semibold">{total.toFixed(2)} лв</span>
        </div>
        {error && (
          <p className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700" role="alert">
            {error}
          </p>
        )}
        <PrimaryButton className="mt-3 w-full" disabled={pending} onClick={submit}>
          {pending ? "Запазване…" : "Потвърди"}
        </PrimaryButton>
      </Card>

      {rawText && (
        <details className="text-sm text-fg-muted">
          <summary className="min-h-11 cursor-pointer py-2">Разпознат текст</summary>
          <pre className="whitespace-pre-wrap">{rawText}</pre>
        </details>
      )}
    </div>
  );
}
