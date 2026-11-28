export const MONTHS_BG = [
  "януари", "февруари", "март", "април", "май", "юни",
  "юли", "август", "септември", "октомври", "ноември", "декември",
];
export const DAYS_BG = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд"];
export const PAY_TYPE_LABELS: Record<string, string> = {
  monthly: "Месечна заплата",
  hourly: "На час",
  daily: "На ден",
};
export const PAY_RATE_UNIT: Record<string, string> = {
  monthly: "€ / месец",
  hourly: "€ / час",
  daily: "€ / ден",
};

const eur = new Intl.NumberFormat("bg-BG", { style: "currency", currency: "EUR" });
export const fmtEur = (n: number) => eur.format(n);
export const fmtHours = (n: number) => `${Number(n.toFixed(2)).toLocaleString("bg-BG")} ч`;

export function monthLabel(month: string) {
  const [y, m] = month.split("-").map(Number);
  const name = MONTHS_BG[m - 1] ?? month;
  return `${name} ${y}`;
}
export const isMonth = (s: string) => /^\d{4}-(0[1-9]|1[0-2])$/.test(s);
