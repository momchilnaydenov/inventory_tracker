// Alert rules: pure functions from a snapshot of restaurant data to the list
// of conditions that are true right now. lib/alerts/sync.ts stores them, so a
// condition that stays true is one alert (not a new one every run) and one
// that stops being true is resolved automatically.

import type { Area } from "@/lib/permissions";
import type { RiskLevel } from "@/lib/stock";

export type Severity = "info" | "warning" | "critical";

export type AlertCandidate = {
  key: string;
  kind: AlertKind;
  severity: Severity;
  title: string;
  body?: string;
  href?: string;
};

export type AlertKind = "stock" | "count_stale" | "invoice_scan" | "payroll" | "busy_day";

/** Who may see an alert: roles that can use this area. */
export const KIND_AREA: Record<AlertKind, Area> = {
  stock: "stock",
  count_stale: "stock",
  invoice_scan: "invoices",
  payroll: "payroll",
  busy_day: "forecast",
};

export type AlertSnapshot = {
  now: Date;
  ingredients: {
    id: string;
    name: string;
    unit: string;
    leadTimeDays: number;
    risk: RiskLevel;
    daysLeft: number | null;
    suggestedQty: number;
  }[];
  /** latest manual stock count across all ingredients (null = never) */
  lastCountAt: Date | null;
  pendingScans: { id: string; fileName: string; createdAt: Date }[];
  activeStaff: number;
  /** "YYYY-MM" months that have an approved payroll run */
  approvedPayrollMonths: string[];
  events: { id: string; name: string; date: Date; upliftPct: number | null }[];
};

const DAY = 24 * 60 * 60 * 1000;
const STALE_COUNT_DAYS = 3;
const SCAN_WAIT_HOURS = 24;
const PAYROLL_DUE_DAY = 5;
const BUSY_UPLIFT_PCT = 20;
const BUSY_LOOKAHEAD_DAYS = 3;

function r1(n: number) {
  return Math.round(n * 10) / 10;
}

/** Whole units (бр, оп) round up; weights and volumes keep one decimal. */
function qty(n: number, unit: string) {
  return unit === "бр" || unit === "оп" ? Math.ceil(n) : r1(n);
}

function daysBg(n: number) {
  return n === 1 ? "1 ден" : `${n} дни`;
}

function monthName(ym: string) {
  const [y, m] = ym.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, 15)).toLocaleDateString("bg-BG", { month: "long", year: "numeric", timeZone: "UTC" });
}

function sofiaParts(d: Date) {
  const p = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Sofia", year: "numeric", month: "2-digit", day: "2-digit" })
    .formatToParts(d);
  const get = (t: string) => Number(p.find((x) => x.type === t)?.value);
  return { year: get("year"), month: get("month"), day: get("day") };
}

function fmtDay(d: Date) {
  return d.toLocaleDateString("bg-BG", { timeZone: "Europe/Sofia", weekday: "short", day: "numeric", month: "short" });
}

export function evaluateAlerts(s: AlertSnapshot): AlertCandidate[] {
  const out: AlertCandidate[] = [];

  // 1. Stock running out before the next delivery (red) or soon (yellow).
  for (const i of s.ingredients) {
    if (i.risk !== "red" && i.risk !== "yellow") continue;
    const days =
      i.daysLeft === null
        ? ""
        : `${i.daysLeft < 1 ? "Остава под 1 ден" : `${Math.floor(i.daysLeft) === 1 ? "Остава" : "Остават"} ~${daysBg(Math.floor(i.daysLeft))}`}, доставката отнема ${daysBg(i.leadTimeDays)}. `;
    out.push({
      key: `stock:${i.id}`,
      kind: "stock",
      severity: i.risk === "red" ? "critical" : "warning",
      title: i.risk === "red" ? `Свършва: ${i.name}` : `Намалява: ${i.name}`,
      body: `${days}${i.suggestedQty > 0 ? `Поръчайте ${qty(i.suggestedQty, i.unit)} ${i.unit}.` : ""}`.trim() || undefined,
      href: `/ingredients/${i.id}`,
    });
  }

  // 2. Nobody has counted stock for a while → risk colours are guesses.
  if (s.ingredients.length > 0) {
    const age = s.lastCountAt ? (s.now.getTime() - s.lastCountAt.getTime()) / DAY : Infinity;
    if (age >= STALE_COUNT_DAYS) {
      out.push({
        key: "count_stale",
        kind: "count_stale",
        severity: "warning",
        title: s.lastCountAt ? `Складът не е броен от ${daysBg(Math.floor(age))}` : "Складът още не е броен",
        body: "Без свежо броене прогнозите за свършване са неточни.",
        href: "/stock",
      });
    }
  }

  // 3. Scanned invoices waiting for review.
  for (const sc of s.pendingScans) {
    if (s.now.getTime() - sc.createdAt.getTime() < SCAN_WAIT_HOURS * 60 * 60 * 1000) continue;
    out.push({
      key: `invoice_scan:${sc.id}`,
      kind: "invoice_scan",
      severity: "warning",
      title: "Сканирана фактура чака преглед",
      body: sc.fileName,
      href: `/invoices/scan/${sc.id}`,
    });
  }

  // 4. Last month's payroll not approved after the 5th.
  const { year, month, day } = sofiaParts(s.now);
  if (s.activeStaff > 0 && day >= PAYROLL_DUE_DAY) {
    const prev = month === 1 ? `${year - 1}-12` : `${year}-${String(month - 1).padStart(2, "0")}`;
    if (!s.approvedPayrollMonths.includes(prev)) {
      out.push({
        key: `payroll:${prev}`,
        kind: "payroll",
        severity: "warning",
        title: `Заплатите за ${monthName(prev)} не са одобрени`,
        href: "/payroll/runs",
      });
    }
  }

  // 5. A busy day is coming (forecast event with a big uplift).
  const until = s.now.getTime() + BUSY_LOOKAHEAD_DAYS * DAY;
  for (const e of s.events) {
    const t = e.date.getTime();
    if (t < s.now.getTime() - DAY / 2 || t > until) continue;
    if ((e.upliftPct ?? 0) < BUSY_UPLIFT_PCT) continue;
    out.push({
      key: `busy_day:${e.id}`,
      kind: "busy_day",
      severity: "info",
      title: `Натоварен ден: ${fmtDay(e.date)}`,
      body: `${e.name} — очаквани ~+${Math.round(e.upliftPct ?? 0)}% продажби. Проверете склада и графика.`,
      href: "/forecast",
    });
  }

  return out;
}
