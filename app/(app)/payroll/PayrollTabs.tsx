"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const TABS = [
  { href: "/payroll", label: "Преглед", exact: true },
  { href: "/payroll/staff", label: "Персонал" },
  { href: "/payroll/shifts", label: "Смени" },
  { href: "/payroll/runs", label: "Заплати" },
];

export function PayrollTabs() {
  const pathname = usePathname();
  return (
    <nav className="-mx-1 mb-5 flex gap-1 overflow-x-auto rounded-2xl border border-border bg-card p-1">
      {TABS.map((t) => {
        const active = t.exact ? pathname === t.href : pathname.startsWith(t.href);
        return (
          <Link
            key={t.href}
            href={t.href}
            className={`flex min-h-11 flex-1 items-center justify-center whitespace-nowrap rounded-xl px-3 text-sm font-medium transition-colors ${
              active ? "bg-terracotta text-white shadow-sm" : "text-fg-muted hover:bg-card-alt"
            }`}
          >
            {t.label}
          </Link>
        );
      })}
    </nav>
  );
}
