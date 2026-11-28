import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { updateStaff } from "../../actions";
import { StaffForm } from "../StaffForm";

export default async function EditStaffPage({ params }: { params: Promise<{ id: string }> }) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  const { id } = await params;
  const staff = await db.staff.findFirst({ where: { id, userId } });
  if (!staff) notFound();

  return (
    <div>
      <div className="flex items-center gap-3">
        <Link href="/payroll/staff" className="inline-flex min-h-11 items-center py-2 pr-3 text-terracotta">← Назад</Link>
        <h2 className="text-lg font-semibold">{staff.name}</h2>
      </div>
      <StaffForm action={updateStaff.bind(null, id)} submitLabel="Запази промените" staff={staff} />
    </div>
  );
}
