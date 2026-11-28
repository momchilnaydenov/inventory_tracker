import { db } from "@/lib/db";

export const RATES_NOTE = "Демо ставки — проверете с вашия счетоводител";
export const RATES_EFFECTIVE_FROM = new Date("2026-01-01T00:00:00.000Z");

export const DEFAULT_RATES: Record<string, number> = {
  employee_pension: 0.0658,
  employee_sickness: 0.014,
  employee_unemployment: 0.004,
  employee_dzpo: 0.022,
  employee_health: 0.032,
  employer_pension: 0.0822,
  employer_sickness: 0.021,
  employer_unemployment: 0.006,
  employer_dzpo: 0.028,
  employer_tzpb: 0.004,
  employer_health: 0.048,
  income_tax: 0.1,
  max_insurable_income: 2111.64,
  minimum_wage: 620.2,
  night_hour_supplement_eur: 0.15,
  holiday_multiplier: 2.0,
  overtime_multiplier: 1.5,
};

export type Rates = Record<string, number>;

/** Inserts the default rows if missing (idempotent). */
export async function ensureDefaultRates() {
  const count = await db.statutoryRate.count();
  if (count > 0) return;
  for (const [key, value] of Object.entries(DEFAULT_RATES)) {
    await db.statutoryRate.upsert({
      where: { key_effectiveFrom: { key, effectiveFrom: RATES_EFFECTIVE_FROM } },
      update: {},
      create: { key, value, effectiveFrom: RATES_EFFECTIVE_FROM, note: RATES_NOTE },
    });
  }
}

/** Latest row per key with effectiveFrom <= date. Missing keys fall back to defaults. */
export async function getRates(date: Date = new Date()): Promise<Rates> {
  await ensureDefaultRates();
  const rows = await db.statutoryRate.findMany({
    where: { effectiveFrom: { lte: date } },
    orderBy: { effectiveFrom: "asc" },
  });
  const out: Rates = { ...DEFAULT_RATES };
  for (const r of rows) out[r.key] = r.value; // ascending: later rows overwrite
  return out;
}
