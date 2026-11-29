"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { resolveNav } from "./sections";
import { useRole } from "./RoleContext";
import { canOpenPath } from "@/lib/permissions";

export function SectionTabs() {
  const pathname = usePathname();
  const { section, tab } = resolveNav(pathname);
  const role = useRole();
  const tabs = section ? section.tabs.filter((t) => canOpenPath(role, t.href)) : [];
  if (!section || tabs.length < 2) return null;

  return (
    <nav
      aria-label={section.label}
      className="sticky top-0 z-30 border-b border-border bg-bg/95 backdrop-blur"
    >
      <div className="flex gap-2 overflow-x-auto px-4 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {tabs.map((t) => {
          const active = tab?.href === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={`flex min-h-11 shrink-0 items-center whitespace-nowrap rounded-full px-4 text-sm font-medium transition-colors ${
                active
                  ? "bg-terracotta text-white shadow-sm"
                  : "border border-border bg-card text-fg-muted hover:text-fg"
              }`}
            >
              {t.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
