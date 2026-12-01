// Pages used to animate themselves; app/(app)/template.tsx now does it for
// every page, so this only keeps existing imports working.
export function PageTransition({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
