# Task 002: Route protection with proxy.ts (Next 16)
Complexity: standard      Model: sonnet

## Goal
Logged-out visitors are redirected to /login by a Next 16 `proxy.ts` file. The old no-op `middleware.ts` is removed (the `middleware` file name is deprecated in Next 16 and renamed `proxy`).

## Context to read first
- AGENTS.md
- node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md  (read the whole "Exports", "Matcher" and "Migration to Proxy" parts)
- middleware.ts  (current no-op, project root)
- lib/auth.ts  (session cookie is named `inv_session`; DO NOT import this file into the proxy, it is `server-only` and throws without JWT_SECRET)
- app/(app)/layout.tsx  (this already verifies the JWT and redirects; the proxy is only a fast first gate)

## Files to touch
- proxy.ts  (create, project root)
- middleware.ts  (delete)

## Acceptance criteria
- [ ] `proxy.ts` exports a function named `proxy(request: NextRequest)` and a `config` with a `matcher`.
- [ ] If the request path is NOT public and the cookie `inv_session` is absent, return `NextResponse.redirect(new URL("/login", request.url))`.
- [ ] Public (never redirected): `/login`, `/register`, and everything under them; plus `_next/static`, `_next/image`, `favicon.ico`, `manifest.json`, `icons/`, and any file with an extension in `public/` should not be affected (use the matcher to exclude these, same idea as the old matcher).
- [ ] The proxy only checks that the cookie EXISTS. It does not verify the JWT (the layout does that). Add one short comment explaining why.
- [ ] A logged-in user visiting /login is NOT redirected (avoids redirect loops when a cookie is expired or invalid).
- [ ] The cookie name is written as a string literal `"inv_session"` with a comment saying it must match `SESSION_COOKIE` in lib/auth.ts.
- [ ] `middleware.ts` no longer exists.
- [ ] No new dependencies.

## Commands to verify
- `npx tsc --noEmit` prints nothing, exit 0.
- `npx eslint proxy.ts` prints nothing, exit 0.
- `ls middleware.ts proxy.ts` shows that only proxy.ts exists.
- Do NOT run `npm run build` and do NOT start the dev server (the architect will test the redirect itself).

## Do NOT
- Do not edit lib/auth.ts, app/(app)/layout.tsx, or anything in app/login, app/register.
- Do not touch `quickBypassLoginAction`.
- Do not add JWT verification, database access, or new packages to the proxy.

## Report
Write your answer to .handoff/reports/report-002.md using the report format in your instructions, then READ IT BACK with the Read tool to confirm it exists.
