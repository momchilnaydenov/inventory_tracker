"use client";

import { createContext, useContext, useMemo } from "react";
import { MotionConfig } from "framer-motion";
import { canOpenPath, type Role } from "@/lib/permissions";
import { SECTIONS, type NavSection } from "./sections";

type Shell = { role: Role; alertCount: number; isDemo: boolean };
const ShellContext = createContext<Shell>({ role: "owner", alertCount: 0, isDemo: false });

export function RoleProvider({ role, alertCount, isDemo, children }: Shell & { children: React.ReactNode }) {
  const value = useMemo(() => ({ role, alertCount, isDemo }), [role, alertCount, isDemo]);
  return (
    <ShellContext.Provider value={value}>
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ShellContext.Provider>
  );
}

export function useRole(): Role {
  return useContext(ShellContext).role;
}

/** True when this is the shared demo restaurant visitors land in. */
export function useIsDemo(): boolean {
  return useContext(ShellContext).isDemo;
}

/** Open (not acknowledged) alerts for this restaurant, as of the last page load. */
export function useAlertCount(): number {
  return useContext(ShellContext).alertCount;
}

/** Navigation sections and tabs this role may open (sections with no tabs left are hidden). */
export function useNavSections(): NavSection[] {
  const role = useRole();
  return useMemo(
    () =>
      SECTIONS.flatMap((s) => {
        if (s.tabs.length === 0) return canOpenPath(role, s.href) ? [s] : [];
        const tabs = s.tabs.filter((t) => canOpenPath(role, t.href));
        if (tabs.length === 0) return [];
        return [{ ...s, tabs, href: tabs[0].href }];
      }),
    [role],
  );
}
