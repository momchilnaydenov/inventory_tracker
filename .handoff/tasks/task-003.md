# Task 003: Set turbopack.root in next.config.ts
Complexity: trivial      Model: haiku

## Goal
`next dev` (Turbopack) uses THIS project folder as its workspace root, instead of guessing `C:\Users\momch` because of a stray package-lock.json there. This should fix 404 on every route.

## Context to read first
- AGENTS.md  (Next.js 16 differs from your memory)
- next.config.ts  (currently an empty config)
- node_modules/next/dist/docs/01-app/03-api-reference/05-config/01-next-config-js/turbopack.md  (find the `root` option; if that exact path does not exist, search the docs folder with Glob for "turbopack.md")

## Files to touch
- next.config.ts  (modify)

## Acceptance criteria
- [ ] `nextConfig` contains `turbopack: { root: <absolute path of the project folder> }`, written the way the docs show it.
- [ ] The path is computed (not a hard-coded "C:\\Users\\..." string), so it works on any machine.
- [ ] The file still has `export default nextConfig;` and keeps the `NextConfig` type.
- [ ] If you need `path` or `__dirname`, check the docs/tsconfig for what works in a `next.config.ts` and say which approach you used and why in the report.

## Commands to verify
- `npx tsc --noEmit` prints nothing, exit 0.
- `npx eslint next.config.ts` prints nothing, exit 0.
- Do NOT start a dev server or run the build (the architect will).

## Do NOT
- Do not touch any other file. No new dependencies. Do not edit proxy.ts or anything under app/ or lib/.

## Report
Return your report as your final message using the report format in your instructions. (The architect files it.)
