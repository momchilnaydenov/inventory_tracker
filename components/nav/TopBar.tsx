"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Settings } from "lucide-react";
import { resolveNav } from "./sections";
import { AlertsBell } from "./AlertsBell";
import { HelpButton } from "@/components/intro/HelpButton";

export function TopBar({ businessName }: { businessName: string }) {
  const pathname = usePathname();
  const { section } = resolveNav(pathname);
  const title =
    pathname === "/" ? businessName : section ? section.label : pathname.startsWith("/settings") ? "Настройки" : pathname.startsWith("/alerts") ? "Известия" : pathname.startsWith("/activity") ? "Активност" : "StockLine";

  return (
    <header className="flex h-14 items-center justify-between border-b border-border bg-bg px-4 md:hidden">
      <p className="truncate text-lg font-semibold tracking-tight">{title}</p>
      <div className="-mr-2 flex items-center">
      <HelpButton />
      <AlertsBell />
      <Link
        href="/settings"
        aria-label="Настройки"
        className="flex h-11 w-11 items-center justify-center rounded-full text-fg-muted hover:bg-card-alt hover:text-fg"
      >
        <Settings className="h-5 w-5" />
      </Link>
      </div>
    </header>
  );
}
