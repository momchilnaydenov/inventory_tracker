# PLAN (architect only)

## Decisions from the user (2026-10-21)
- Keep the CURRENT stack: Next 16, Prisma + Postgres, custom JWT login (`lib/auth.ts`). Do NOT migrate to Supabase.
- CLAUDE.md is partly outdated (it describes Supabase/shadcn). Use it for FEATURES and UX rules only.
- Leave extra features (recipes, invoices, distributors, waste) untouched.
- Strictness 4 of 5. Models chosen per task by complexity.

## Project scale: medium (shift 0)
Reason: a normal app with a Postgres database, a login, and 25 routes; no payments, local dev data only. Re-rate to large if per-restaurant tenancy / several users are added.
Note: 011-015 have no task files (done by one coder agent without them, 2026-10-22); report-011-015 and review-011-015 cover them.

## Goal
Audit each CLAUDE.md phase against the real code, fix the gaps, verify, move on.

## Known facts (verified by architect)
- `npx tsc --noEmit` passes at start.
- `middleware.ts` is a no-op; `app/(app)/layout.tsx` already redirects to /login when logged out.
- `components/BottomNav.tsx` exists but is not used. Layout only renders desktop `Sidebar`.
- `app/login/actions.ts` has `quickBypassLoginAction` (logs in as first user). SECURITY RISK. User chose to keep it for development (see Phase 1 list).
- Next 16: read `node_modules/next/dist/docs/` before using Next APIs (see AGENTS.md).

## Phase 1 — Foundation
- [x] 001 ACCEPTED (code ok; report file was missing, see review-001) (standard, sonnet) Mobile layout: show BottomNav on small screens, Sidebar only on md+
- [x] 002 ACCEPTED (standard, sonnet; re-rated from hard once the Next 16 `proxy.ts` docs were confirmed) Route protection: proxy.ts replaces middleware.ts. Tested at runtime: 307 to /login.
- [x] 003 ACCEPTED (trivial, haiku) Set `turbopack.root` in next.config.ts. Tested: default `next dev` now works (307 / 200). Root cause confirmed.
- [x] 004 ACCEPTED (standard, sonnet) BUG: invalid/expired cookie gave HTTP 500 because getSessionUserId() deleted the cookie during render. Fixed. Tested: junk cookie -> 307 /login.
- [x] 005 ACCEPTED (trivial, haiku) Register audit by code reading. Code path is correct (User row, cookie, redirect "/"). Live end-to-end test still NOT done.
- [x] 006 ACCEPTED (trivial, haiku) app/register: catch duplicate-email race (Prisma P2002) and return the Bulgarian error; change label "Название на ресторанта" to "Име на ресторанта".
- [x] 007 ACCEPTED (standard, sonnet) Add loading.tsx and error.tsx (Bulgarian copy) for route segments, per CLAUDE.md UI rules.
- [x] 008 ACCEPTED via 008b on 2026-10-22 after Docker restart: register -> dashboard, bcrypt hash stored, logout, duplicate message, test row deleted. (Earlier BLOCKED note follows.) Heads-up: data model is single-tenant, so every new account sees the admin's inventory. Earlier note: BLOCKED 2026-10-22: register form renders (new label OK) but POST /register returned 500 = Prisma P1017 "Server has closed the connection" at db.user.findUnique. Cause is the environment: the Docker/WSL layer is overloaded (`docker exec ... psql` hung 60s with no output; other project's supabase containers unhealthy). No test user was created (create never ran). Needs the user to restart Docker Desktop / WSL, then re-run.
- [x] 009 ACCEPTED (trivial, haiku) define `pb-safe-bottom` in app/globals.css.
- [ ] ? USER DECISION: `next dev` (Turbopack) returns 404 for every route here; `next dev --webpack` works. Suspected cause (unproven): stray C:\Users\momch\package-lock.json makes Next pick the wrong workspace root. Options: set `turbopack.root` in next.config.ts, or remove the stray lockfile.
- [ ] (deferred) quickBypassLoginAction: USER DECIDED 2026-10-21 to keep it during development. MUST be removed before production (remind the user at Phase 7).

## Status 2026-10-22 (end of session)
- `npm run build` PASSED (exit 0, 25 routes, TypeScript ok) after tasks 004-009.
- Phase 1 self-check still open: live register test (008) blocked until Docker/WSL is restarted (DB not responding).
- Next after 008: audit Phase 2 (ingredients + suppliers CRUD) the same architect/builder way. Also remember viewport-fit=cover check (review-009) and removing quickBypassLoginAction before production.

## Phase 2 (audited 2026-10-22, task 010 ACCEPTED; see report-010 / review-010)
Fix queue, no schema change needed (safe to start):
- [x] 011 ACCEPTED compile-level, see review-011-015 (standard, sonnet) ingredients/actions.ts + distributors/actions.ts: validate unit/category enums, reject NaN/negative, trim/dedupe names, catch Prisma errors (P2025, FK) and return a Bulgarian message instead of the error page.
- [x] 012 ACCEPTED compile-level (standard, sonnet) Delete: add a confirm step; block/explain delete when stock history or invoices exist (offer clear message).
- [x] 013 ACCEPTED compile-level, heights not measured (trivial, haiku) Mobile rules: components/ui.tsx input base text-base (16px) and min-h-11 on inputs/buttons; enlarge pills, "Премахни", header add links to >=44px; padding on "← Назад" links.
- [x] 014 ACCEPTED compile-level (trivial, haiku) Replace English strings in ingredients/IngredientsClient.tsx with Bulgarian (or t() keys); show localized name on the detail page.
- [x] 015 ACCEPTED compile-level (standard, sonnet) Linked supplier rows: allow editing the price of an already-linked distributor on the ingredient detail page.
- [x] 011-015 BROWSER-VERIFIED 2026-10-22 (review-011-015-browser.md). Architect fixed 2 bugs: ingredient detail page crash (unlinkAction arrow), 14px inputs. Follow-up: seed ingredient names are English + display translation, so duplicate check misses "бекон" vs "Bacon" -> rename seed rows to Bulgarian in 016.
USER DECISION first (needs Prisma schema + migration, hard, sonnet):
- [x] 016 ACCEPTED 2026-10-22 (review-016; browser-verified). Add missing fields: Ingredient coverDays/leadTimeDays/isActive; Distributor viber/category/deliveryDays/minOrderAmount; DistributorIngredient isPreferred; unit "оп"; extra categories. Prerequisite for Phase 3 days-left logic.
  USER APPROVED 2026-10-22 (incl. Bulgarian seed rename). task-016.md written: hard, step 3, sonnet/high. DB backup: .handoff/backup-before-016.sql (pg_dump, 74 KB).
- [ ] 017 LAUNCHED 2026-10-22 (standard, step 2, sonnet/medium; 9 small files, user asked for one task) UI for new fields + one category label source + seed isPreferred.: ingredient form coverDays/leadTimeDays/preferred supplier; distributor form viber/category/deliveryDays/minOrderAmount.
- [ ] 018 PLAN (2026-11-18, awaiting user OK before any migration):
  - 018a schema + backfill (hard, sonnet/high): add required `userId` (FK User, onDelete Cascade, @@index) to ROOT tables only: Ingredient, Distributor, Recipe. Children inherit owner via parent (StockMovement, DistributorIngredient, RecipeIngredient -> Ingredient/Recipe; Invoice -> Distributor; InvoiceLineItem -> Invoice; Order -> Recipe). Migration: add nullable column, UPDATE all rows to admin@stockline.app's id, then SET NOT NULL. pg_dump backup first (.handoff/backup-before-018.sql). Seed sets userId.
  - [x] 018a ACCEPTED 2026-11-18 (user approved). Backup .handoff/backup-before-018.sql (76 KB). Migration 20261118144501_per_restaurant_ownership applied via migrate deploy (no reset). Architect-verified: Ingredient 16/Distributor 3/Recipe 8 rows, 0 NULL userId, 3 FKs ON DELETE CASCADE, StockMovement 345 untouched; tsc + build OK (coder); browser: created ТЕСТ018 via form -> owner admin@stockline.app, then deleted. Creates set userId in ingredients/distributors/import/recipes actions + seed. Distributor/recipe/import creates NOT browser-tested.
  - 018b scope every query (hard, sonnet/high): helper `requireUserId()`; 63 db calls in 23 files (app/(app)/**, lib/stock-server.ts). Reads filter by userId (children via relation filter, e.g. `ingredient: { userId }`); updates/deletes use `updateMany/deleteMany where {id, userId}` or check ownership first; creates set userId; cross-links (ingredient<->distributor, recipe<->ingredient, invoice lines) must verify both sides belong to the same user.
  - Verify: register 2nd account -> sees empty lists; guessing an admin ingredient URL -> 404; admin still sees all data.
- [ ] 018 (original note) Per-restaurant data ownership. USER DECIDED 2026-10-22: PER RESTAURANT (each account sees only its own data). Schema + auth-adjacent -> step 3, sonnet/high; likely split in 2 (schema+backfill, then scope every query). Re-rate project scale to large if needed.
- [ ] ? Decide: nav targets (/orders/purchase, /distributors) stay as they are.

## Phase 3 — Stock counting (2026-11-17, done by coder agent, no task file)
- [x] Usage-based model: lib/stock.ts computeStockStats (pure) + lib/stock-server.ts getStockStatsMap (2 batched queries). Divides by days actually tracked (1..14), not always 14 — user informed. calcRisk/suggestedQty removed; all pages use the new stats.
- [x] /stock: active only, days-left badge, "Последно" + date, confirm dialog (StockCountForm.tsx).
- [x] Architect fix: grey ingredients below par are still auto-included in Smart Order.
- [x] tsc 0 errors, npm run build OK. Scratch unit cases a-f correct.
- [x] BROWSER-VERIFIED 2026-11-18 (Docker OK again). Before: all rows grey "Без данни" (seed is 3 months old) = correct. Entered 3 counts via confirm dialog ("Запази 3 променени наличности?"): Домати 23.75->20 => green "74 дни" (3.75/14=0.268/day, 20/0.268=74.7); Кромид 21.06->3 => yellow "2 дни" (18.06/14=1.29/day, 3/1.29=2.3), suggested 7 kg (=par 10 - 3 > 7*1.29-3); Салата 10.82->8 => green "40 дни". Same badges on /stock, /ingredients, dashboard (tiles 1 supplier / 1 risky / 2 overstock = correct), /ingredients/[id] (badge + newest bar yellow). SSR HTML of /orders/purchase groups Кромид under Fresh Valley (correct).
- [x] FALSE ALARM 2026-11-18: /orders/purchase looked stuck on "Зареждане…" only because the browser pane was HIDDEN. React 19 reveals streamed Suspense content ($RC) after the next paint, and a hidden pane never paints. A screenshot (which forces a paint) showed the page fine: Кромид yellow 7 kg 8.40 лв under Fresh Valley. LESSON: verify with screenshots or a visible pane, not innerText alone.
  - Coder change kept (compiles, build OK): components/PurchaseOrderPdf.tsx loads @react-pdf only on click (pdf().toBlob()); SmartOrderClient + QuickOrderModal import it directly (no next/dynamic). NOT verified: actual PDF download + Cyrillic glyphs (default Helvetica may not render Cyrillic -> likely needs a registered font; check in Phase 5).
  - New minor bug: Smart Order shows float noise "5.8999999999999995 л" (Течна сметана) -> round display quantities (Phase 5).
- Env: Turbopack dev panics here ("Next.js package not found", panic log in %TEMP%). Use `npx next dev --webpack` (.claude/launch.json "dev").
- Phase 4/5 audit notes seen in passing: detail chart shows 20 bars (spec: last 14 counts); movement log shows ~20 rows (spec: last 5); NO purchase-order table exists in schema (`Order` = sales) -> "Потвърди всички поръчки" + /orders history per CLAUDE.md need checking in Phase 5/6.
- Open: task 017 has a report but no review yet.

## Later phases
2 Core data, 3 Stock counting, 4 Dashboard, 5 Smart orders, 6 History + CSV import, 7 Polish + PWA. Each is audited the same way when reached.
