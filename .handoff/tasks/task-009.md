# Task 009: Define the `pb-safe-bottom` utility
Complexity: trivial      Model: haiku

## Goal
`components/BottomNav.tsx` line 23 uses the class `pb-safe-bottom`, which is not defined anywhere, so it does nothing. Define it so the bottom bar gets extra bottom padding on phones with a home-indicator (iPhone notch area).

## Context to read first
- app/globals.css  (Tailwind v4: file starts with `@import "tailwindcss"`; look at how other custom rules are written)
- components/BottomNav.tsx  (line 23 only)

## Files to touch
- app/globals.css  (modify)
Only this file.

## Acceptance criteria
- [ ] globals.css contains a Tailwind v4 custom utility exactly like:
  ```css
  @utility pb-safe-bottom {
    padding-bottom: env(safe-area-inset-bottom);
  }
  ```
  placed after the existing `.bottom-nav-spacer` rule at the end of the file (keep a blank line before it).
- [ ] No other line of globals.css changes.

## Commands to verify
- `npx tsc --noEmit` prints nothing (can exceed 2 minutes; use a long timeout).
- `grep -n "pb-safe-bottom" app/globals.css` shows the new rule.

## Do NOT
- Edit any other file, start a server, run `npm run build` (the architect does it), or add dependencies.

## Report
Return your report as your final message using the report format in your instructions. (The architect files it.)
