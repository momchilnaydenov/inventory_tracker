"use client";

import { useState } from "react";
import { ActionForm } from "@/components/ActionForm";
import { Input, Label, PrimaryButton } from "@/components/ui";
import { computeRun } from "../actions";
import { monthLabel, isMonth } from "@/lib/payroll/format";

export function ComputeRunForm({ defaultMonth }: { defaultMonth: string }) {
  const [month, setMonth] = useState(defaultMonth);
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <ActionForm action={computeRun} className="flex flex-col gap-3">
        <div>
          <Label>Месец</Label>
          <Input type="month" name="month" required value={month} onChange={(e) => setMonth(e.target.value)} />
        </div>
        <PrimaryButton type="submit" className="w-full">
          Изчисли заплати за {isMonth(month) ? monthLabel(month) : "месеца"}
        </PrimaryButton>
        <p className="text-xs text-fg-muted">Ако за месеца вече има чернова, тя се заменя с ново изчисление.</p>
      </ActionForm>
    </div>
  );
}
