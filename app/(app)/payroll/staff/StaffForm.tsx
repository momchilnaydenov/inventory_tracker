import { ActionForm } from "@/components/ActionForm";
import { Input, Label, Select, PrimaryButton } from "@/components/ui";
import { PAY_TYPE_LABELS } from "@/lib/payroll/format";
import { ymdOf } from "@/lib/payroll/calc";

type Action = (prev: { error?: string } | null, fd: FormData) => Promise<{ error?: string } | null>;

export function StaffForm({
  action,
  submitLabel,
  staff,
}: {
  action: Action;
  submitLabel: string;
  staff?: { name: string; role: string; payType: string; rate: number; hasDzpo: boolean; startDate: Date; isActive: boolean };
}) {
  return (
    <ActionForm action={action} className="mt-2 flex flex-col gap-5">
      <div>
        <Label>Име *</Label>
        <Input type="text" name="name" required defaultValue={staff?.name} />
      </div>
      <div>
        <Label>Длъжност *</Label>
        <Input type="text" name="role" required defaultValue={staff?.role} placeholder="напр. Готвач, Сервитьор" />
      </div>
      <div>
        <Label>Тип заплащане *</Label>
        <Select name="payType" defaultValue={staff?.payType ?? "monthly"}>
          {Object.entries(PAY_TYPE_LABELS).map(([v, l]) => (
            <option key={v} value={v}>{l}</option>
          ))}
        </Select>
      </div>
      <div>
        <Label>Ставка в € (бруто: на месец / час / ден) *</Label>
        <Input type="number" name="rate" required min="0.01" step="0.01" inputMode="decimal" defaultValue={staff?.rate} />
      </div>
      <div>
        <Label>Начална дата *</Label>
        <Input type="date" name="startDate" required defaultValue={ymdOf(staff?.startDate ?? new Date())} />
      </div>
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" name="hasDzpo" defaultChecked={staff?.hasDzpo ?? true} className="h-5 w-5 accent-terracotta" />
        Осигурява се в ДЗПО (роден след 31.12.1959)
      </label>
      <label className="flex min-h-11 items-center gap-3 text-sm">
        <input type="checkbox" name="isActive" defaultChecked={staff?.isActive ?? true} className="h-5 w-5 accent-terracotta" />
        Активен
      </label>
      <PrimaryButton type="submit" className="mt-2 w-full">{submitLabel}</PrimaryButton>
    </ActionForm>
  );
}
