"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Settings, LogOut } from "lucide-react";
import { logoutAction } from "@/app/(app)/actions";
import { useTranslation } from "@/lib/i18n/context";
import { LanguageSwitcher } from "./LanguageSwitcher";
import { resolveNav } from "@/components/nav/sections";
import { useNavSections } from "@/components/nav/RoleContext";
import { AlertsBell } from "@/components/nav/AlertsBell";
import { HelpButton } from "@/components/intro/HelpButton";

export function Sidebar({ businessName }: { businessName: string }) {
  const pathname = usePathname();
  const { t } = useTranslation();
  const { section: current, tab } = resolveNav(pathname);
  const sections = useNavSections();

  return (
    <aside className="hidden h-screen w-60 md:flex shrink-0 sticky top-0 flex-col border-r border-border bg-card-alt px-4 py-6">
      <div className="flex items-center justify-between px-2 pb-6">
        <div className="min-w-0">
          <p className="text-lg font-semibold tracking-tight text-terracotta">StockLine</p>
          <p className="mt-0.5 truncate text-xs text-fg-muted">{businessName}</p>
        </div>
        <div className="flex items-center gap-1">
          <AlertsBell />
          <LanguageSwitcher />
        </div>
      </div>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
        {sections.map((s) => {
          const active = current?.id === s.id;
          const Icon = s.icon;
          return (
            <div key={s.id}>
              <Link
                href={s.href}
                aria-current={active && s.tabs.length === 0 ? "page" : undefined}
                className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
                  active
                    ? "bg-terracotta/10 text-terracotta font-semibold"
                    : "text-fg-muted hover:bg-white hover:text-fg"
                }`}
              >
                <Icon className="h-5 w-5" />
                {s.label}
              </Link>
              {active && s.tabs.length > 0 && (
                <div className="mt-1 mb-2 ml-5 flex flex-col gap-0.5 border-l border-border pl-3">
                  {s.tabs.map((tb) => (
                    <Link
                      key={tb.href}
                      href={tb.href}
                      aria-current={tab?.href === tb.href ? "page" : undefined}
                      className={`flex min-h-9 items-center rounded-lg px-3 text-sm transition-colors ${
                        tab?.href === tb.href
                          ? "font-semibold text-terracotta"
                          : "text-fg-muted hover:text-fg"
                      }`}
                    >
                      {tb.label}
                    </Link>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </nav>

      <div className="flex flex-col gap-1">
        <HelpButton withLabel />
        <Link
          href="/settings"
          className={`flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm font-medium transition-colors ${
            pathname.startsWith("/settings")
              ? "bg-terracotta/10 text-terracotta font-semibold"
              : "text-fg-muted hover:bg-white hover:text-fg"
          }`}
        >
          <Settings className="h-5 w-5" />
          {t("nav_settings")}
        </Link>
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 text-left text-sm font-medium text-fg-muted transition-colors hover:bg-white hover:text-brick"
          >
            <LogOut className="h-5 w-5" />
            {t("nav_logout")}
          </button>
        </form>
      </div>
    </aside>
  );
}
