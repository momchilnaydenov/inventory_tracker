# Task 007: Add loading.tsx and error.tsx (Bulgarian)
Complexity: standard      Model: sonnet

## Goal
Pages show a Bulgarian loading state while data loads and a Bulgarian error screen with a retry button when rendering fails. Nested routes inherit the nearest boundary, so three locations cover every route: `app/(app)/` (all app pages), and `app/` root (covers /login and /register).

## Context to read first
- node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/error.md  (Next 16.2: the error component receives `error` and `unstable_retry`; it MUST be a Client Component)
- node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/loading.md
- components/ui.tsx  (SecondaryButton / PrimaryButton, 'use client')
- app/(app)/layout.tsx  (what already wraps the pages)
- app/globals.css  (colour tokens: bg-bg, text-fg, text-fg-muted, text-terracotta, border-border, bg-card)

## Files to touch (create exactly these three)
- app/(app)/loading.tsx  (create)
- app/(app)/error.tsx  (create)
- app/error.tsx  (create)
Nothing else.

## Acceptance criteria
- [ ] `app/(app)/loading.tsx`: server component, default export, centred spinner (a div with Tailwind `animate-spin` ring) plus the text "Зареждане…". Keep it small.
- [ ] `app/(app)/error.tsx` and `app/error.tsx`: start with `"use client";`, default export taking `{ error, unstable_retry }` typed as `{ error: Error & { digest?: string }; unstable_retry: () => void }`.
- [ ] Both show the heading "Нещо се обърка" and the text "Възникна грешка. Опитайте отново.", plus a button "Опитай отново" that calls `unstable_retry()`. Button minimum height 44px (`min-h-11`). Use `PrimaryButton` from "@/components/ui".
- [ ] Do not render `error.message` to the user (it can leak internals).
- [ ] All user-visible text is Bulgarian. No emojis needed.
- [ ] The root `app/error.tsx` uses full-screen centring (`min-h-screen`); the `(app)` one is centred in the content area (`min-h-[60vh]`).

## Commands to verify
- `npx tsc --noEmit` prints nothing (can exceed 2 minutes; use a long timeout).
- `npx eslint "app/(app)/loading.tsx" "app/(app)/error.tsx" app/error.tsx` prints nothing.

## Do NOT
- Edit any existing file. Create no other files. Add no dependencies. Start no server.
- Use `reset` (old API); use `unstable_retry`.

## Report
Return your report as your final message using the report format in your instructions. (The architect files it.)
