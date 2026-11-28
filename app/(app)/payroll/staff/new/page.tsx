import Link from "next/link";
import { createStaff } from "../../actions";
import { StaffForm } from "../StaffForm";

export default function NewStaffPage() {
  return (
    <div>
      <div className="flex items-center gap-3">
        <Link href="/payroll/staff" className="inline-flex min-h-11 items-center py-2 pr-3 text-terracotta">← Назад</Link>
        <h1 className="text-xl font-semibold">Нов служител</h1>
      </div>
      <StaffForm action={createStaff} submitLabel="Запази служителя" />
    </div>
  );
}
