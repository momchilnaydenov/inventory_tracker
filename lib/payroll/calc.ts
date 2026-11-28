// Pure payroll calculation (no DB). Money in EUR.

export type PayType = "monthly" | "hourly" | "daily";

export type CalcRates = Record<string, number>;

export interface CalcShift {
  startAt: Date;
  endAt: Date;
  breakMinutes: number;
}

export interface CalcStaff {
  payType: PayType;
  rate: number;
  hasDzpo: boolean;
  startDate: Date;
}

export interface CalcResult {
  hoursRegular: number;
  hoursNight: number;
  hoursHoliday: number;
  daysWorked: number;
  gross: number;
  employeeContrib: number;
  incomeTax: number;
  net: number;
  employerContrib: number;
}

export const TZ = "Europe/Sofia";

export function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

// ── Bulgarian public holidays ───────────────────────────
const FIXED_HOLIDAYS = ["01-01", "03-03", "05-01", "05-06", "05-24", "09-06", "09-22", "12-24", "12-25", "12-26"];
// Orthodox Good Friday, Saturday, Easter Sunday, Easter Monday
const EASTER: Record<number, string[]> = {
  2026: ["2026-04-10", "2026-04-11", "2026-04-12", "2026-04-13"],
  2027: ["2027-04-30", "2027-05-01", "2027-05-02", "2027-05-03"],
};

export function isHoliday(ymd: string) {
  const year = Number(ymd.slice(0, 4));
  return FIXED_HOLIDAYS.includes(ymd.slice(5)) || (EASTER[year] ?? []).includes(ymd);
}

// ── Europe/Sofia time helpers ───────────────────────────
const fmt = new Intl.DateTimeFormat("en-CA", {
  timeZone: TZ,
  hourCycle: "h23",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  second: "2-digit",
});

export interface Parts {
  y: number;
  mo: number;
  d: number;
  h: number;
  mi: number;
}

export function sofiaParts(date: Date): Parts {
  const p: Record<string, string> = {};
  for (const x of fmt.formatToParts(date)) p[x.type] = x.value;
  return { y: +p.year, mo: +p.month, d: +p.day, h: +p.hour, mi: +p.minute };
}

export function ymdOf(date: Date) {
  const p = sofiaParts(date);
  return `${p.y}-${String(p.mo).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
}

/** Wall-clock time in Sofia -> UTC Date. */
export function fromSofia(y: number, mo: number, d: number, h = 0, mi = 0): Date {
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  let t = guess;
  for (let i = 0; i < 2; i++) {
    const p = sofiaParts(new Date(t));
    const asUtc = Date.UTC(p.y, p.mo - 1, p.d, p.h, p.mi);
    t += guess - asUtc;
  }
  return new Date(t);
}

export function monthBounds(month: string): { start: Date; end: Date } {
  const [y, m] = month.split("-").map(Number);
  const start = fromSofia(y, m, 1);
  const end = m === 12 ? fromSofia(y + 1, 1, 1) : fromSofia(y, m + 1, 1);
  return { start, end };
}

export function daysInMonth(month: string) {
  const [y, m] = month.split("-").map(Number);
  return new Date(Date.UTC(y, m, 0)).getUTCDate();
}

/** Mon–Fri days that are not public holidays, from `fromDay` (1-based) to month end. */
export function workingDays(month: string, fromDay = 1) {
  const [y, m] = month.split("-").map(Number);
  let n = 0;
  for (let d = fromDay; d <= daysInMonth(month); d++) {
    const dow = new Date(Date.UTC(y, m - 1, d)).getUTCDay();
    const ymd = `${month}-${String(d).padStart(2, "0")}`;
    if (dow !== 0 && dow !== 6 && !isHoliday(ymd)) n++;
  }
  return n;
}

// ── Hours split ─────────────────────────────────────────
export interface HoursSplit {
  regular: number;
  night: number; // night hours on non-holiday days
  holiday: number; // all hours on public holidays (night included)
  nightAll: number; // every night hour (basis for the night supplement)
  days: number; // distinct worked days
}

/**
 * Splits shift minutes into regular / night (22:00–06:00) / public-holiday.
 * The unpaid break is deducted from regular hours. Only minutes inside the month count.
 */
export function splitHours(shifts: CalcShift[], month: string): HoursSplit {
  const { start, end } = monthBounds(month);
  let reg = 0, night = 0, hol = 0, nightAll = 0;
  const days = new Set<string>();
  const offCache = new Map<number, Parts>();

  for (const s of shifts) {
    let sReg = 0, sNight = 0, sHol = 0, sNightAll = 0;
    const from = Math.max(s.startAt.getTime(), start.getTime());
    const to = Math.min(s.endAt.getTime(), end.getTime());
    for (let t = from; t < to; t += 60_000) {
      // cache the Sofia parts per 15-minute bucket (cheap and exact enough: offsets change on the hour)
      const bucket = Math.floor(t / 900_000);
      let p = offCache.get(bucket);
      if (!p) {
        p = sofiaParts(new Date(bucket * 900_000));
        offCache.set(bucket, p);
      }
      const isNight = p.h >= 22 || p.h < 6;
      const ymd = `${p.y}-${String(p.mo).padStart(2, "0")}-${String(p.d).padStart(2, "0")}`;
      if (isHoliday(ymd)) sHol++;
      else if (isNight) sNight++;
      else sReg++;
      if (isNight) sNightAll++;
    }
    if (to > from) days.add(ymdOf(s.startAt));
    // deduct break from regular (then night, then holiday if nothing else left)
    let br = Math.max(0, s.breakMinutes || 0);
    for (const k of ["reg", "night", "hol"] as const) {
      const cur = k === "reg" ? sReg : k === "night" ? sNight : sHol;
      const take = Math.min(cur, br);
      br -= take;
      if (k === "reg") sReg -= take;
      else if (k === "night") { sNight -= take; sNightAll -= take; }
      else sHol -= take;
    }
    reg += sReg; night += sNight; hol += sHol; nightAll += Math.max(0, sNightAll);
  }
  return {
    regular: round2(reg / 60),
    night: round2(night / 60),
    holiday: round2(hol / 60),
    nightAll: round2(nightAll / 60),
    days: days.size,
  };
}

// ── Contributions ───────────────────────────────────────
export function contributionRates(rates: CalcRates, hasDzpo: boolean) {
  const g = (k: string) => rates[k] ?? 0;
  const employee =
    g("employee_pension") + g("employee_sickness") + g("employee_unemployment") + g("employee_health") + g("employee_dzpo");
  const employer =
    g("employer_pension") + g("employer_sickness") + g("employer_unemployment") + g("employer_tzpb") + g("employer_health") + g("employer_dzpo");
  // Without ДЗПО the 2nd-pillar share goes to the state pension fund: the total stays the same.
  void hasDzpo;
  return { employee, employer };
}

export function calcPayroll(staff: CalcStaff, shifts: CalcShift[], month: string, rates: CalcRates): CalcResult {
  const h = splitHours(shifts, month);
  const nightSupp = rates.night_hour_supplement_eur ?? 0;
  const holMult = rates.holiday_multiplier ?? 2;
  let gross = 0;

  if (staff.payType === "monthly") {
    const [y, m] = month.split("-").map(Number);
    const total = workingDays(month);
    let worked = total;
    const sd = sofiaParts(staff.startDate);
    const startYm = sd.y * 12 + sd.mo;
    const curYm = y * 12 + m;
    if (startYm > curYm) worked = 0;
    else if (startYm === curYm) worked = workingDays(month, sd.d);
    const base = total > 0 ? staff.rate * (worked / total) : staff.rate;
    const hourlyEq = total > 0 ? staff.rate / (total * 8) : 0;
    const holidayExtra = h.holiday * hourlyEq * (holMult - 1);
    gross = base + h.nightAll * nightSupp + holidayExtra;
  } else if (staff.payType === "hourly") {
    gross = (h.regular + h.night) * staff.rate + h.holiday * staff.rate * holMult + h.nightAll * nightSupp;
  } else {
    gross = h.days * staff.rate + h.nightAll * nightSupp;
  }
  gross = round2(gross);

  const base = Math.min(gross, rates.max_insurable_income ?? Infinity);
  const r = contributionRates(rates, staff.hasDzpo);
  const employeeContrib = round2(base * r.employee);
  const employerContrib = round2(base * r.employer);
  const incomeTax = round2(Math.max(0, gross - employeeContrib) * (rates.income_tax ?? 0.1));
  const net = round2(gross - employeeContrib - incomeTax);

  return {
    hoursRegular: h.regular,
    hoursNight: h.night,
    hoursHoliday: h.holiday,
    daysWorked: h.days,
    gross,
    employeeContrib,
    incomeTax,
    net,
    employerContrib,
  };
}

/** Default demo rates for the self-check script (mirrors lib/payroll/rates.ts). */
export const DEFAULT_RATES_FOR_CHECK: CalcRates = {
  employee_pension: 0.0658, employee_sickness: 0.014, employee_unemployment: 0.004, employee_dzpo: 0.022, employee_health: 0.032,
  employer_pension: 0.0822, employer_sickness: 0.021, employer_unemployment: 0.006, employer_dzpo: 0.028, employer_tzpb: 0.004, employer_health: 0.048,
  income_tax: 0.1, max_insurable_income: 2111.64, minimum_wage: 620.2, night_hour_supplement_eur: 0.15, holiday_multiplier: 2.0, overtime_multiplier: 1.5,
};
