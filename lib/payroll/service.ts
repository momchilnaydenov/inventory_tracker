import "server-only";
import { db } from "@/lib/db";
import { getRates } from "./rates";
import { calcPayroll, monthBounds, type CalcResult } from "./calc";

export interface MonthLine extends CalcResult {
  staffId: string;
  name: string;
  role: string;
}

/** Calculates payroll for every active staff member (and inactive ones that worked) in the month. */
export async function computeMonth(userId: string, month: string): Promise<MonthLine[]> {
  const { start, end } = monthBounds(month);
  const rates = await getRates(start);
  const staff = await db.staff.findMany({
    where: {
      userId,
      OR: [{ isActive: true }, { shifts: { some: { startAt: { gte: start, lt: end } } } }],
      startDate: { lt: end },
    },
    include: { shifts: { where: { startAt: { gte: start, lt: end } } } },
    orderBy: { name: "asc" },
  });
  return staff.map((s) => ({
    staffId: s.id,
    name: s.name,
    role: s.role,
    ...calcPayroll(s, s.shifts, month, rates),
  }));
}

export async function monthRevenue(userId: string, month: string): Promise<number> {
  const { start, end } = monthBounds(month);
  const orders = await db.order.findMany({
    where: { date: { gte: start, lt: end }, recipe: { userId } },
    select: { quantitySold: true, recipe: { select: { sellingPrice: true } } },
  });
  return orders.reduce((sum, o) => sum + o.quantitySold * o.recipe.sellingPrice, 0);
}

export const labourCost = (l: { gross: number; employerContrib: number }) => l.gross + l.employerContrib;
