// Run: npx tsx lib/payroll/calc.check.ts
import assert from "node:assert/strict";
import { calcPayroll, splitHours, fromSofia, DEFAULT_RATES_FOR_CHECK } from "./calc";

const near = (a: number, b: number, msg: string) => assert.ok(Math.abs(a - b) < 0.011, `${msg}: ${a} != ${b}`);
const R = DEFAULT_RATES_FOR_CHECK;
const month = "2026-03";

// 1. Monthly 2000, started long ago, no shifts: employee 13.78% = 275.60, tax = 172.44, net = 1551.96, employer 18.92% = 378.40
let r = calcPayroll({ payType: "monthly", rate: 2000, hasDzpo: true, startDate: new Date("2020-01-01") }, [], month, R);
near(r.gross, 2000, "gross"); near(r.employeeContrib, 275.6, "emp"); near(r.incomeTax, 172.44, "tax");
near(r.net, 1551.96, "net"); near(r.employerContrib, 378.4, "er");

// 2. Cap: gross 3000 -> contributions on 2111.64 only (13.78% = 290.98)
r = calcPayroll({ payType: "monthly", rate: 3000, hasDzpo: true, startDate: new Date("2020-01-01") }, [], month, R);
near(r.employeeContrib, 290.98, "capped emp");
near(r.incomeTax, (3000 - 290.98) * 0.1, "capped tax");

// 3. Hourly 10 EUR: 8h on Mon 2 Mar 09:00-17:30 with 30 min break -> 8h regular, gross 80
const day = (d: number, h1: number, m1: number, h2: number, m2: number, br = 0) => ({
  startAt: fromSofia(2026, 3, d, h1, m1),
  endAt: h2 < h1 ? fromSofia(2026, 3, d + 1, h2, m2) : fromSofia(2026, 3, d, h2, m2),
  breakMinutes: br,
});
r = calcPayroll({ payType: "hourly", rate: 10, hasDzpo: true, startDate: new Date("2020-01-01") }, [day(2, 9, 0, 17, 30, 30)], month, R);
near(r.hoursRegular, 8, "regular h"); near(r.gross, 80, "hourly gross");

// 4. Night shift 20:00 -> 04:00 (8h): 2 regular, 6 night. Gross = 8*10 + 6*0.15 = 80.90
r = calcPayroll({ payType: "hourly", rate: 10, hasDzpo: true, startDate: new Date("2020-01-01") }, [day(4, 20, 0, 4, 0)], month, R);
near(r.hoursRegular, 2, "reg"); near(r.hoursNight, 6, "night"); near(r.gross, 80.9, "night gross");

// 5. Holiday: 3 Mar 2026 (Liberation Day) 10:00-18:00 hourly 10 -> 8h*10*2 = 160
r = calcPayroll({ payType: "hourly", rate: 10, hasDzpo: true, startDate: new Date("2020-01-01") }, [day(3, 10, 0, 18, 0)], month, R);
near(r.hoursHoliday, 8, "holiday h"); near(r.gross, 160, "holiday gross");

// 6. Easter Monday 13 Apr 2026 is a holiday
const h = splitHours([{ startAt: fromSofia(2026, 4, 13, 10), endAt: fromSofia(2026, 4, 13, 12), breakMinutes: 0 }], "2026-04");
near(h.holiday, 2, "easter");

// 7. Daily 60 EUR x 2 days
r = calcPayroll({ payType: "daily", rate: 60, hasDzpo: true, startDate: new Date("2020-01-01") }, [day(2, 9, 0, 17, 0), day(5, 9, 0, 17, 0)], month, R);
near(r.gross, 120, "daily gross");

// 8. Monthly started 16 Mar 2026: working days Mar 2026 = 22 (no holiday on weekday: 3 Mar is Tue -> 21). 16..31 = 12
r = calcPayroll({ payType: "monthly", rate: 2100, hasDzpo: true, startDate: new Date("2026-03-16T08:00:00Z") }, [], month, R);
near(r.gross, 2100 * (12 / 21), "prorated");

console.log("calc.check: all assertions passed");
