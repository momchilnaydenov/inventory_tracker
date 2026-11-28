"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Settings } from "lucide-react";
import { resolveNav } from "./sections";

export function TopBar({ businessName }: { businessName: string }) {
  const pathname = usePathname();
  const { section } = resolveNav(pathname);
  const title =
    pathname === "/" ? businessName : section ? section.label : pathname.startsWith("/settings") ? "Настройки" : "StockLine";

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-bg px-4 md:hidden">
      <p className="truncate text-lg font-semibold tracking-tight">{title}</p>
      <Link
        href="/settings"
        aria-label="Настройки"
        className="-mr-2 flex h-11 w-11 items-center justify-center rounded-full text-fg-muted hover:bg-card-alt hover:text-fg"
      >
        <Settings className="h-5 w-5" />
      </Link>
    </header>
  );
}
