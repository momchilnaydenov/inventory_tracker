// Who may use what. Pure and client-safe: used by the layout (page access),
// server actions / API routes (via requireUserId(area)) and the navigation.

export type Role = "owner" | "manager" | "chef" | "staff";

export type Area =
  | "dashboard"
  | "stock" // stock counts and waste
  | "ingredients" // ingredient catalogue, CSV import
  | "invoices"
  | "purchasing" // smart order, distributors / suppliers
  | "sales" // item sales entry and history
  | "recipes"
  | "profit"
  | "forecast"
  | "payroll"
  | "team" // invites, roles
  | "activity"
  | "alerts"
  | "assistant"
  | "restaurant" // restaurant name / currency, onboarding
  | "account"; // own password, notifications, sign out

const ALL: Area[] = [
  "dashboard", "stock", "ingredients", "invoices", "purchasing", "sales", "recipes", "profit",
  "forecast", "payroll", "team", "activity", "alerts", "assistant", "restaurant", "account",
];

const ACCESS: Record<Role, ReadonlySet<Area>> = {
  owner: new Set(ALL),
  manager: new Set(ALL.filter((a) => a !== "restaurant")),
  chef: new Set<Area>(["dashboard", "stock", "ingredients", "invoices", "purchasing", "recipes", "forecast", "alerts", "account"]),
  staff: new Set<Area>(["stock", "account"]),
};

export const ROLE_LABELS: Record<Role, string> = {
  owner: "Собственик",
  manager: "Управител",
  chef: "Готвач",
  staff: "Персонал",
};

export const ROLE_HINTS: Record<Role, string> = {
  owner: "Всичко, включително настройки на обекта",
  manager: "Всичко освен настройките на обекта",
  chef: "Склад, фактури, поръчки, рецепти, известия — без пари и заплати",
  staff: "Само отчитане на наличности и брак",
};

/** Roles a given role may invite or assign. */
export function assignableRoles(role: Role): Role[] {
  if (role === "owner") return ["manager", "chef", "staff"];
  if (role === "manager") return ["chef", "staff"];
  return [];
}

export function canUseArea(role: Role, area: Area): boolean {
  return ACCESS[role].has(area);
}

// Longest prefix wins. Anything not listed is owner/manager only ("team").
const ROUTES: [string, Area][] = [
  ["/stock", "stock"],
  ["/ingredients", "ingredients"],
  ["/import", "ingredients"],
  ["/invoices", "invoices"],
  ["/orders/purchase", "purchasing"],
  ["/distributors", "purchasing"],
  ["/suppliers", "purchasing"],
  ["/orders", "sales"],
  ["/recipes", "recipes"],
  ["/profit", "profit"],
  ["/forecast", "forecast"],
  ["/payroll", "payroll"],
  ["/team", "team"],
  ["/activity", "activity"],
  ["/alerts", "alerts"],
  ["/settings", "account"],
];

export function areaForPath(pathname: string): Area {
  if (pathname === "/") return "dashboard";
  let best: [string, Area] | null = null;
  for (const r of ROUTES) {
    if ((pathname === r[0] || pathname.startsWith(r[0] + "/")) && (!best || r[0].length > best[0].length)) best = r;
  }
  return best ? best[1] : "team";
}

export function canOpenPath(role: Role, pathname: string): boolean {
  return canUseArea(role, areaForPath(pathname));
}

/** Where a role lands when it opens something it may not see. */
export function homeFor(role: Role): string {
  return canUseArea(role, "dashboard") ? "/" : "/stock";
}
