"use client";

import Link from "next/link";
import { Bell } from "lucide-react";
import { canUseArea } from "@/lib/permissions";
import { useAlertCount, useRole } from "./RoleContext";

export function AlertsBell() {
  const role = useRole();
  const count = useAlertCount();
  if (!canUseArea(role, "alerts")) return null;
  const label = count > 0 ? `Известия: ${count} отворени` : "Известия";
  return (
    <Link
      href="/alerts"
      aria-label={label}
      className="relative flex h-11 w-11 items-center justify-center rounded-full text-fg-muted hover:bg-card-alt hover:text-fg"
    >
      <Bell className="h-5 w-5" />
      {count > 0 && (
        <span key={count} className="animate-pop absolute top-1.5 right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-brick px-1 text-[11px] font-semibold leading-none text-white">
          {count > 99 ? "99+" : count}
        </span>
      )}
    </Link>
  );
}
