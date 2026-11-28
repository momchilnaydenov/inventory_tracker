"use client";

import { ActionForm } from "@/components/ActionForm";
import { Input, Label, Select, PrimaryButton } from "@/components/ui";
import { addShift } from "../actions";

export function AddShiftForm({ staff, defaultDate }: { staff: { id: string; name: string }[]; defaultDate: string }) {
  return (
    <div className="rounded-2xl border border-border bg-card p-4 shadow-sm">
      <h3 className="mb-3 font-medium">Добави смяна</h3>
      <ActionForm action={addShift} className="grid grid-cols-2 gap-3">
        <div className="col-span-2">
          <Label>Служител</Label>
          <Select name="staffId" required defaultValue="">
            <option value="" disabled>— изберете —</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </Select>
        </div>
        <div className="col-span-2">
          <Label>Дата</Label>
          <Input type="date" name="date" required defaultValue={defaultDate} />
        </div>
        <div>
          <Label>От час</Label>
          <Input type="time" name="start" required defaultValue="09:00" />
        </div>
        <div>
          <Label>До час</Label>
          <Input type="time" name="end" required defaultValue="17:00" />
        </div>
        <div className="col-span-2">
          <Label>Почивка (минути)</Label>
          <Input type="number" name="breakMinutes" min="0" max="480" step="5" defaultValue={30} inputMode="numeric" />
          <p className="mt-1 text-xs text-fg-muted">Ако крайният час е преди началния, смяната минава през полунощ.</p>
        </div>
        <PrimaryButton type="submit" className="col-span-2 w-full">Добави смяна</PrimaryButton>
      </ActionForm>
    </div>
  );
}
