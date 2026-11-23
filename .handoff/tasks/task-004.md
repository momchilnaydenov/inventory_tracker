# Task 004: Stop 500 error on invalid/expired session cookie
Complexity: standard      Model: sonnet

## Goal
A request carrying an invalid or expired `inv_session` cookie must be treated as "logged out" (redirect to `/login`) instead of crashing with HTTP 500.

## Context to read first
- lib/auth.ts  (function `getSessionUserId`, lines ~50-60)
- app/(app)/layout.tsx  (how it uses the result and redirects)
- AGENTS.md  (Next 16 differs from your memory; cookies can only be modified in Server Actions / Route Handlers, not during rendering)

## Files to touch
- lib/auth.ts  (modify)
Only this file.

## Acceptance criteria
- [ ] `getSessionUserId()` no longer calls `store.delete(...)` (or any cookie write).
- [ ] When the token is missing or invalid it returns `null`.
- [ ] When the token is valid it still returns `payload.sub`.
- [ ] `destroySession()` and `createSession()` are unchanged (they run in Server Actions, where cookie writes are allowed).
- [ ] A short comment explains why the cookie is not deleted here.

## Commands to verify
- `npx tsc --noEmit` prints nothing (may take over 2 minutes; use a long timeout).
- `npx eslint lib/auth.ts` prints nothing.

## Do NOT
- Edit any other file.
- Start a dev server (the architect does the curl test).
- Add dependencies or new features.

## Report
Return your report as your final message using the report format in your instructions. (The architect files it.)
