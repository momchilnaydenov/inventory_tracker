import ExcelJS from "exceljs";
import { db } from "@/lib/db";
import { requireUserId } from "@/lib/auth";
import { monthLabel } from "@/lib/payroll/format";

export async function GET(_req: Request, ctx: { params: Promise<{ runId: string }> }) {
  const userId = await requireUserId("payroll");
  if (!userId) return new Response("Unauthorized", { status: 401 });
  const { runId } = await ctx.params;
  const run = await db.payrollRun.findFirst({
    where: { id: runId, userId },
    include: { lines: { include: { staff: true }, orderBy: { staff: { name: "asc" } } } },
  });
  if (!run) return new Response("Not found", { status: 404 });

  const wb = new ExcelJS.Workbook();
  const ws = wb.addWorksheet(`Заплати ${run.month}`);
  ws.columns = [
    { header: "Служител", key: "name", width: 24 },
    { header: "Длъжност", key: "role", width: 18 },
    { header: "Редовни часове", key: "reg", width: 14 },
    { header: "Нощни часове", key: "night", width: 14 },
    { header: "Празнични часове", key: "hol", width: 16 },
    { header: "Бруто (€)", key: "gross", width: 12 },
    { header: "Осигуровки служител (€)", key: "ec", width: 22 },
    { header: "Данък (€)", key: "tax", width: 12 },
    { header: "Нето (€)", key: "net", width: 12 },
    { header: "Осигуровки работодател (€)", key: "er", width: 24 },
    { header: "Общ разход (€)", key: "cost", width: 14 },
  ];
  ws.getRow(1).font = { bold: true };
  const r2 = (n: number) => Math.round(n * 100) / 100;
  for (const l of run.lines) {
    ws.addRow({
      name: l.staff.name, role: l.staff.role,
      reg: l.hoursRegular, night: l.hoursNight, hol: l.hoursHoliday,
      gross: l.gross, ec: l.employeeContrib, tax: l.incomeTax, net: l.net, er: l.employerContrib,
      cost: r2(l.gross + l.employerContrib),
    });
  }
  const lines = run.lines;
  const sum = (f: (l: (typeof lines)[number]) => number) => r2(lines.reduce((s, l) => s + f(l), 0));
  const total = ws.addRow({
    name: "ОБЩО", reg: sum((l) => l.hoursRegular), night: sum((l) => l.hoursNight), hol: sum((l) => l.hoursHoliday),
    gross: sum((l) => l.gross), ec: sum((l) => l.employeeContrib), tax: sum((l) => l.incomeTax), net: sum((l) => l.net),
    er: sum((l) => l.employerContrib), cost: sum((l) => l.gross + l.employerContrib),
  });
  total.font = { bold: true };
  ws.addRow([]);
  ws.addRow([`Ведомост за ${monthLabel(run.month)}. Изчислението е подготовка за счетоводителя, не е официален фиш.`]);

  const buf = await wb.xlsx.writeBuffer();
  return new Response(buf as ArrayBuffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="zaplati-${run.month}.xlsx"`,
    },
  });
}
