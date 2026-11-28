"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logoutAction } from "@/app/(app)/actions";
import { useTranslation } from "@/lib/i18n/context";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { TranslationKey } from "@/lib/i18n/dict";

const links: { href: string; key: TranslationKey }[] = [
  { href: "/", key: "nav_home" },
  { href: "/orders/purchase", key: "nav_order" },
  { href: "/ingredients", key: "nav_ingredients" },
  { href: "/recipes", key: "nav_recipes" },
  { href: "/invoices", key: "nav_invoices" },
  { href: "/orders", key: "nav_sales" },
  { href: "/distributors", key: "nav_distributors" },
  { href: "/forecast", key: "nav_forecast" },
  { href: "/payroll", key: "nav_payroll" },
  { href: "/profit", key: "nav_profit" },
  { href: "/settings", key: "nav_settings" },
];

export function Sidebar({ businessName }: { businessName: string }) {
  const pathname = usePathname();
  const { t } = useTranslation();

  return (
    <aside className="hidden h-full w-60 md:flex shrink-0 flex-col border-r border-border bg-card-alt px-4 py-6">
      <div className="flex items-center justify-between px-2 pb-6">
        <div>
          <p className="text-lg font-semibold tracking-tight text-terracotta">StockLine</p>
          <p className="mt-0.5 truncate text-xs text-fg-muted">{businessName}</p>
        </div>
        <LanguageSwitcher />
      </div>

      <nav className="flex flex-1 flex-col gap-1">
        {links.map((link) => {
          const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                active
                  ? "bg-terracotta/10 text-terracotta font-semibold"
                  : "text-fg-muted hover:bg-white hover:text-fg"
              }`}
            >
              {t(link.key)}
            </Link>
          );
        })}
      </nav>

      <form action={logoutAction}>
        <button
          type="submit"
          className="w-full rounded-xl px-3 py-2.5 text-left text-sm font-medium text-fg-muted transition-colors hover:bg-white hover:text-brick"
        >
          {t("nav_logout")}
        </button>
      </form>
    </aside>
  );
}

