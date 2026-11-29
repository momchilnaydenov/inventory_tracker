import { Home, Package, ShoppingCart, BarChart3, Users, type LucideIcon } from "lucide-react";

export type NavTab = { href: string; label: string };
export type NavSection = {
  id: string;
  label: string;
  href: string; // landing route (first tab or the section itself)
  icon: LucideIcon;
  tabs: NavTab[];
  accent?: boolean;
};

export const SECTIONS: NavSection[] = [
  { id: "home", label: "Начало", href: "/", icon: Home, tabs: [] },
  {
    id: "stock",
    label: "Склад",
    href: "/stock",
    icon: Package,
    tabs: [
      { href: "/stock", label: "Наличности" },
      { href: "/ingredients", label: "Съставки" },
      { href: "/invoices", label: "Фактури" },
      { href: "/stock/waste", label: "Брак" },
    ],
  },
  {
    id: "order",
    label: "Поръчай",
    href: "/orders/purchase",
    icon: ShoppingCart,
    accent: true,
    tabs: [
      { href: "/orders/purchase", label: "Умна поръчка" },
      { href: "/distributors", label: "Доставчици" },
    ],
  },
  {
    id: "analytics",
    label: "Анализ",
    href: "/orders",
    icon: BarChart3,
    tabs: [
      { href: "/orders", label: "Продажби" },
      { href: "/recipes", label: "Рецепти" },
      { href: "/profit", label: "Печалба" },
      { href: "/forecast", label: "Прогноза" },
    ],
  },
  {
    id: "team",
    label: "Екип",
    href: "/payroll",
    icon: Users,
    tabs: [
      { href: "/payroll", label: "Преглед" },
      { href: "/payroll/staff", label: "Персонал" },
      { href: "/payroll/shifts", label: "Смени" },
      { href: "/payroll/runs", label: "Заплати" },
      { href: "/team", label: "Достъп" },
    ],
  },
];

function matches(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(href + "/");
}

/** Longest matching path prefix across all section tabs. */
export function resolveNav(pathname: string): { section: NavSection | null; tab: NavTab | null } {
  if (pathname === "/") return { section: SECTIONS[0], tab: null };
  let best: { section: NavSection; tab: NavTab } | null = null;
  for (const section of SECTIONS) {
    for (const tab of section.tabs) {
      if (matches(pathname, tab.href) && (!best || tab.href.length > best.tab.href.length)) {
        best = { section, tab };
      }
    }
  }
  return best ?? { section: null, tab: null };
}
