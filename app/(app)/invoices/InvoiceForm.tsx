"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { motion, AnimatePresence } from "framer-motion";
import { Input, Label, PrimaryButton, SecondaryButton, Select } from "@/components/ui";
import { unitLabel } from "@/lib/labels";
import { createInvoice } from "./actions";

type IngredientOption = { id: string; name: string; unit: string; costPerUnit: number };
type Row = { key: number; ingredientId: string; quantity: string; unitPrice: string };

export function InvoiceForm({
  distributors,
  ingredients,
}: {
  distributors: { id: string; name: string }[];
  ingredients: IngredientOption[];
}) {
  const [rows, setRows] = useState<Row[]>([
    {
      key: 0,
      ingredientId: ingredients[0]?.id ?? "",
      quantity: "",
      unitPrice: String(ingredients[0]?.costPerUnit ?? ""),
    },
  ]);
  const nextKey = useMemo(() => rows.reduce((m, r) => Math.max(m, r.key), 0) + 1, [rows]);
  const ingredientById = useMemo(() => new Map(ingredients.map((i) => [i.id, i])), [ingredients]);

  const total = rows.reduce(
    (sum, r) => sum + (Number(r.quantity) || 0) * (Number(r.unitPrice) || 0),
    0
  );

  function addRow() {
    setRows((r) => [
      ...r,
      { key: nextKey, ingredientId: ingredients[0]?.id ?? "", quantity: "", unitPrice: "" },
    ]);
  }

  function removeRow(key: number) {
    setRows((r) => r.filter((row) => row.key !== key));
  }

  return (
    <form action={createInvoice} className="flex flex-col gap-5">
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <Label>Доставчик *</Label>
          <Select name="distributorId" required defaultValue={distributors[0]?.id ?? ""}>
            {distributors.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name}
              </option>
            ))}
          </Select>
        </div>
        <div>
          <Label>Номер на фактура / стокова разписка *</Label>
          <Input name="invoiceNumber" required placeholder="напр. Ф-004921" />
        </div>
      </div>
      <div>
        <Label>Дата на доставка *</Label>
        <Input name="date" type="date" defaultValue={new Date().toISOString().slice(0, 10)} />
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <Label>Доставени артикули</Label>
          <button
            type="button"
            onClick={addRow}
            className="text-xs font-semibold text-terracotta hover:text-terracotta-dark"
          >
            + Добави артикул
          </button>
        </div>
        <div className="flex flex-col gap-3">
          <AnimatePresence initial={false}>
            {rows.map((row) => {
              const ing = ingredientById.get(row.ingredientId);
              const lineTotal = (Number(row.quantity) || 0) * (Number(row.unitPrice) || 0);
              return (
                <motion.div
                  key={row.key}
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: "auto" }}
                  exit={{ opacity: 0, height: 0 }}
                  className="flex flex-wrap sm:flex-nowrap items-center gap-2 sm:gap-3"
                >
                  <Select
                    name="ingredientId[]"
                    value={row.ingredientId}
                    onChange={(e) => {
                      const newIngId = e.target.value;
                      const selected = ingredientById.get(newIngId);
                      setRows((rs) =>
                        rs.map((r) =>
                          r.key === row.key
                            ? {
                                ...r,
                                ingredientId: newIngId,
                                unitPrice: selected?.costPerUnit ? String(selected.costPerUnit) : r.unitPrice,
                              }
                            : r
                        )
                      );
                    }}
                    className="flex-1 min-w-[140px]"
                  >
                    {ingredients.map((i) => (
                      <option key={i.id} value={i.id}>
                        {i.name}
                      </option>
                    ))}
                  </Select>
                  <div className="flex items-center gap-1">
                    <Input
                      name="quantity[]"
                      type="number"
                      step="0.001"
                      placeholder="Колич."
                      value={row.quantity}
                      onChange={(e) =>
                        setRows((rs) =>
                          rs.map((r) => (r.key === row.key ? { ...r, quantity: e.target.value } : r))
                        )
                      }
                      className="w-20 sm:w-24"
                    />
                    <span className="w-8 text-xs text-fg-muted shrink-0">{ing ? unitLabel(ing.unit) : ""}</span>
                  </div>
                  <Input
                    name="unitPrice[]"
                    type="number"
                    step="0.01"
                    placeholder="Ед. цена"
                    value={row.unitPrice}
                    onChange={(e) =>
                      setRows((rs) =>
                        rs.map((r) => (r.key === row.key ? { ...r, unitPrice: e.target.value } : r))
                      )
                    }
                    className="w-24"
                  />
                  <span className="w-20 text-right text-xs font-semibold tabular-nums text-fg">
                    {lineTotal.toFixed(2)} лв
                  </span>
                  <button
                    type="button"
                    onClick={() => removeRow(row.key)}
                    className="text-xs font-medium text-brick hover:text-brick-dark px-1 py-1"
                  >
                    Премахни
                  </button>
                </motion.div>
              );
            })}
          </AnimatePresence>
          {ingredients.length === 0 && (
            <p className="text-xs text-fg-muted">
              Няма налични съставки. Първо създайте съставки в меню "Съставки".
            </p>
          )}
        </div>
      </div>

      <div className="rounded-2xl bg-card-alt border border-border p-4 flex items-center justify-between">
        <span className="text-sm font-medium text-fg-muted">Обща сума на фактурата:</span>
        <span className="text-xl font-bold text-terracotta">{total.toFixed(2)} лв</span>
      </div>

      <div className="flex gap-3 mt-2">
        <PrimaryButton type="submit">Запази и заприходи</PrimaryButton>
        <Link href="/invoices">
          <SecondaryButton type="button">Отказ</SecondaryButton>
        </Link>
      </div>
    </form>
  );
}

