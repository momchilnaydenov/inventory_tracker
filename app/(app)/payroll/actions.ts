"use server";

import { logActivity } from "@/lib/activity";
import { syncAlertsQuietly } from "@/lib/alerts/sync";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/auth";
import { fromSofia } from "@/lib/payroll/calc";
import { computeMonth, labourCost } from "@/lib/payroll/service";
import { isMonth } from "@/lib/payroll/format";

type ActionState = { error?: string } | null;

class ValidationError extends Error {}

async function requireUser() {
  const userId = await requireUserId("payroll");
  if (!userId) throw new Error("Не сте влезли");
  return userId;
}

function friendly(e: unknown): string {
  if (e instanceof ValidationError) return e.message;
  const code = (e as { code?: string })?.code;
  if (code === "P2025") return "Записът не е намерен. Може вече да е изтрит.";
  return "Възникна грешка при запазването. Опитайте отново.";
}

// ── Staff ───────────────────────────────────────────────
function parseStaff(fd: FormData) {
  const name = String(fd.get("name") ?? "").trim();
  if (!name) throw new ValidationError("Името е задължително");
  const role = String(fd.get("role") ?? "").trim();
  if (!role) throw new ValidationError("Длъжността е задължителна");
  const payType = String(fd.get("payType") ?? "");
  if (!["monthly", "hourly", "daily"].includes(payType)) throw new ValidationError("Изберете валиден тип заплащане");
  const rateRaw = String(fd.get("rate") ?? "").trim().replace(",", ".");
  const rate = Number(rateRaw);
  if (rateRaw === "" || !Number.isFinite(rate)) throw new ValidationError("Ставката е задължително число");
  if (rate <= 0) throw new ValidationError("Ставката трябва да е по-голяма от 0");
  const startRaw = String(fd.get("startDate") ?? "").trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startRaw)) throw new ValidationError("Въведете валидна начална дата");
  const [y, m, d] = startRaw.split("-").map(Number);
  return {
    name,
    role,
    payType: payType as "monthly" | "hourly" | "daily",
    rate,
    hasDzpo: fd.get("hasDzpo") === "on",
    startDate: fromSofia(y, m, d),
    isActive: fd.get("isActive") === "on",
  };
}

export async function createStaff(_p: ActionState, fd: FormData): Promise<ActionState> {
  const userId = await requireUser();
  try {
    await db.staff.create({ data: { ...parseStaff(fd), userId } });
  } catch (e) {
    return { error: friendly(e) };
  }
  revalidatePath("/payroll", "layout");
  redirect("/payroll/staff");
}

export async function updateStaff(id: string, _p: ActionState, fd: FormData): Promise<ActionState> {
  const userId = await requireUser();
  try {
    const data = parseStaff(fd);
    const res = await db.staff.updateMany({ where: { id, userId }, data });
    if (res.count === 0) throw new ValidationError("Записът не е намерен.");
  } catch (e) {
    return { error: friendly(e) };
  }
  revalidatePath("/payroll", "layout");
  redirect("/payroll/staff");
}

// ── Shifts ──────────────────────────────────────────────
export async function addShift(_p: ActionState, fd: FormData): Promise<ActionState> {
  const userId = await requireUser();
  try {
    const staffId = String(fd.get("staffId") ?? "");
    const staff = await db.staff.findFirst({ where: { id: staffId, userId }, select: { id: true } });
    if (!staff) throw new ValidationError("Изберете служител");
    const date = String(fd.get("date") ?? "");
    const start = String(fd.get("start") ?? "");
    const end = String(fd.get("end") ?? "");
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new ValidationError("Изберете дата");
    if (!/^\d{2}:\d{2}$/.test(start) || !/^\d{2}:\d{2}$/.test(end)) throw new ValidationError("Въведете начален и краен час");
    const brRaw = String(fd.get("breakMinutes") ?? "0").trim();
    const breakMinutes = brRaw === "" ? 0 : Number(brRaw);
    if (!Number.isInteger(breakMinutes) || breakMinutes < 0 || breakMinutes > 480) {
      throw new ValidationError("Почивката трябва да е между 0 и 480 минути");
    }
    const [y, mo, d] = date.split("-").map(Number);
    const [sh, sm] = start.split(":").map(Number);
    const [eh, em] = end.split(":").map(Number);
    const startAt = fromSofia(y, mo, d, sh, sm);
    let endAt = fromSofia(y, mo, d, eh, em);
    if (endAt <= startAt) endAt = fromSofia(y, mo, d + 1, eh, em); // passes midnight
    if (endAt.getTime() - startAt.getTime() > 16 * 3600_000) throw new ValidationError("Смяната не може да е по-дълга от 16 часа");
    if (breakMinutes * 60_000 >= endAt.getTime() - startAt.getTime()) throw new ValidationError("Почивката е по-дълга от смяната");
    await db.shift.create({ data: { staffId, startAt, endAt, breakMinutes } });
  } catch (e) {
    return { error: friendly(e) };
  }
  revalidatePath("/payroll", "layout");
  return null;
}

export async function deleteShift(id: string, _fd: FormData) {
  const userId = await requireUser();
  await db.shift.deleteMany({ where: { id, staff: { userId } } });
  revalidatePath("/payroll", "layout");
}

// ── Runs ────────────────────────────────────────────────
export async function computeRun(_p: ActionState, fd: FormData): Promise<ActionState> {
  const userId = await requireUser();
  let runId: string;
  try {
    const month = String(fd.get("month") ?? "");
    if (!isMonth(month)) throw new ValidationError("Изберете валиден месец");
    const existing = await db.payrollRun.findUnique({ where: { userId_month: { userId, month } } });
    if (existing?.status === "approved") {
      throw new ValidationError("Заплатите за този месец вече са одобрени и не могат да бъдат преизчислени.");
    }
    const lines = await computeMonth(userId, month);
    if (lines.length === 0) throw new ValidationError("Няма активен персонал за този месец. Добавете служители първо.");
    const totals = {
      totalGross: lines.reduce((s, l) => s + l.gross, 0),
      totalNet: lines.reduce((s, l) => s + l.net, 0),
      totalEmployerCost: lines.reduce((s, l) => s + labourCost(l), 0),
    };
    runId = await db.$transaction(async (tx) => {
      const run = existing
        ? await tx.payrollRun.update({ where: { id: existing.id }, data: { ...totals, status: "draft" } })
        : await tx.payrollRun.create({ data: { userId, month, ...totals } });
      await tx.payrollLine.deleteMany({ where: { runId: run.id } });
      await tx.payrollLine.createMany({
        data: lines.map((l) => ({
          runId: run.id,
          staffId: l.staffId,
          hoursRegular: l.hoursRegular,
          hoursNight: l.hoursNight,
          hoursHoliday: l.hoursHoliday,
          gross: l.gross,
          employeeContrib: l.employeeContrib,
          incomeTax: l.incomeTax,
          net: l.net,
          employerContrib: l.employerContrib,
        })),
      });
      return run.id;
    });
  } catch (e) {
    return { error: friendly(e) };
  }
  await logActivity("payroll.compute", "Изчисли заплати", `/payroll/runs/${runId}`);
  revalidatePath("/payroll", "layout");
  redirect(`/payroll/runs/${runId}`);
}

export async function approveRun(id: string, _fd: FormData) {
  const userId = await requireUser();
  await db.payrollRun.updateMany({ where: { id, userId }, data: { status: "approved" } });
  await logActivity("payroll.approve", "Одобри заплати", `/payroll/runs/${id}`);
  await syncAlertsQuietly(userId);
  revalidatePath("/payroll", "layout");
}
