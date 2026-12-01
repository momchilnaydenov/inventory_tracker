"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { resolveNav } from "@/components/nav/sections";
import { useNavSections } from "@/components/nav/RoleContext";

export function BottomNav() {
  const pathname = usePathname();
  const { section: current } = resolveNav(pathname);
  const sections = useNavSections();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 md:hidden border-t border-border/80 bg-card/95 backdrop-blur-md shadow-lg">
      <div className="flex items-end justify-around px-2 pb-safe-bottom">
        {sections.map((s) => {
          const active = current?.id === s.id;
          const Icon = s.icon;
          return (
            <Link
              key={s.id}
              href={s.href}
              aria-current={active ? "page" : undefined}
              className="flex flex-1 flex-col items-center"
            >
              <div
                className={`flex min-h-[56px] w-full flex-col items-center justify-center gap-0.5 px-1 py-2 text-xs font-medium transition-colors ${
                  s.accent
                    ? `mx-1 -mt-3 min-h-[60px] rounded-2xl shadow-md text-white ${
                        active ? "bg-terracotta-dark" : "bg-terracotta"
                      }`
                    : active
                    ? "text-terracotta font-semibold"
                    : "text-fg-muted hover:text-fg"
                }`}
              >
                <Icon className={`${s.accent ? "h-6 w-6" : "h-5 w-5"} transition-transform duration-200 ${active && !s.accent ? "-translate-y-0.5" : ""}`} />
                <span className="leading-none">{s.label}</span>
              </div>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
