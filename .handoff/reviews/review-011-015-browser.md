# Review 011-015 (browser pass) — architect, 2026-10-22
Verdict: ACCEPT, after 2 architect fixes (each under 5 lines).

Setup: `next dev -p 3107`, DB `inventory_tracker-db-1` (user stockline) up, browser pane at 375x812, dev bypass login.

## Checked live
- 014: /ingredients list fully Bulgarian (categories, risk badges, count). PASS.
- 013: /ingredients: 29 visible controls, none < 44px, inputs 16px. PASS.
  /ingredients/[id]: 3 controls at 14px (`text-sm` in IngredientOrderSection.tsx lines ~95, 132, 140). FAIL -> FIXED (removed `text-sm`); re-measured: all 9 inputs 16px, 44-45px.
- 011 ingredients duplicate: "  бекон " was ACCEPTED as new. Cause is NOT the code (`mode: "insensitive"` works; Postgres en_US.utf8 folds Cyrillic: `'Бекон' ilike 'бекон'` = t). Cause: seed rows are stored in English ("Bacon") and translated only on screen by lib/i18n/localize.ts. Real Bulgarian names will be checked correctly. Follow-up: rename seed rows to Bulgarian (suggest inside task 016 migration).
- 011 distributors duplicate: "union meat co. " -> "Доставчик с това наименование вече съществува". PASS.
- BUG (from 015): every /ingredients/[id] page crashed ("Нещо се обърка"). Log: "Functions cannot be passed directly to Client Components ... unlinkAction={function unlinkAction}". page.tsx passed an inline arrow. FIXED: `unlinkAction={unlinkDistributor.bind(null, id)}`. Page renders after fix. Lesson: `tsc`/`build` cannot catch this; compile-level acceptance is not enough for server/client boundaries.
- 012 ingredient delete: confirm text "Сигурни ли сте, че искате да изтриете тази съставка?"; cancel keeps the row (DB count 1); OK deletes and redirects to /ingredients. Blocked on Bacon: "Съставката не може да бъде изтрита, защото има 13 движения на наличност и 3 реда във фактури." PASS.
- 012 distributor delete blocked: "Доставчикът не може да бъде изтрит, защото има 3 фактури." PASS.
- 015 price edit: Union Meat price for Bacon 9 -> 9.5 saved in DB; restored to 9 by SQL.

## Not tested
- Bad price through the form (known: throws -> error page; HTML min=0 prevents most cases).
- Edit (update) forms; distributor create success path.

## Cleanup
Test ingredient "бекон" deleted via UI. Final counts: 15 ingredients, 3 distributors (same as before). Price restored.

## Commands after fixes
`npx tsc --noEmit` exit 0. `npm run build` exit 0.
