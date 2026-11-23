# Task 001: Show bottom nav on mobile, sidebar on desktop
Complexity: standard      Model: sonnet

## Goal
On screens narrower than the Tailwind `md` breakpoint the app shows the fixed bottom navigation bar (`BottomNav`) and hides the `Sidebar`. From `md` upward the Sidebar shows and the BottomNav is hidden. Page content is never hidden behind the bottom bar.

## Context to read first
- AGENTS.md  (Next.js 16 differs from your memory; if you use a Next API you are unsure of, read node_modules/next/dist/docs/ first)
- app/(app)/layout.tsx
- components/BottomNav.tsx
- components/Sidebar.tsx
- app/globals.css  (find how `pb-safe-bottom` and the Tailwind setup are defined; it is Tailwind v4)

## Files to touch
- app/(app)/layout.tsx  (modify)
- components/BottomNav.tsx  (modify)
- components/Sidebar.tsx  (modify, only its outer `<aside>` className)

## Acceptance criteria
- [ ] `layout.tsx` imports and renders `<BottomNav />` once.
- [ ] `BottomNav`'s `<nav>` is hidden at `md` and above (e.g. `md:hidden`).
- [ ] The `<aside>` in `Sidebar` is hidden below `md` and displayed as before at `md` and above (e.g. `hidden md:flex`).
- [ ] `<main>` has extra bottom padding below `md` so the last content is not covered by the 60px+ bottom bar; no extra padding at `md` and above.
- [ ] No new dependencies. No changes to link targets or labels.

## Commands to verify
- `npx tsc --noEmit` prints nothing and exits 0.
- `npm run lint -- --max-warnings=9999` exits with no NEW errors in the three files you touched (run `npx eslint "app/(app)/layout.tsx" components/BottomNav.tsx components/Sidebar.tsx`; paste the output even if empty).
- `git diff --stat` lists exactly the three files above.

## Do NOT
- Do not touch any other file, including pages, i18n files, or Prisma files.
- Do not change nav link hrefs (they intentionally point to /orders/purchase and /distributors).
- Do not run `npm run build`, `npm install`, or any database command.
- Do not remove the `quickBypassLoginAction` or edit anything in app/login.

## Report
Write your answer to .handoff/reports/report-001.md using the report format in your instructions.
