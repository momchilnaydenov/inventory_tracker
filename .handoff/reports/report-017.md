(Filed by the architect from the builder's final message, 2026-10-22; condensed, every checkable claim kept.)
# Report 017
Status: PARTIAL (code done; tsc + build pass; no runtime/DB verification by builder)
## Context files read
All listed; did NOT read node_modules/next/dist/docs (reused existing patterns).
## Files changed
- lib/labels.ts: CATEGORY_LABELS via Object.fromEntries from INGREDIENT_CATEGORY_TRANSLATIONS bg.
- ingredients/actions.ts: parseIntMin; coverDays (int>=1, def 7), leadTimeDays (int>=0, def 1) saved on create/update; createIngredient creates preferred DistributorIngredient in same $transaction (lastPrice = cost or null if 0); new setPreferredDistributor ($transaction updateMany false + update true, revalidatePath + redirect).
- ingredients/new/page.tsx: 2 number inputs + "Предпочитан доставчик" select ("— няма —").
- ingredients/[id]/page.tsx: edit inputs with current values; setPreferredAction={setPreferredDistributor.bind(null, id)}; query unchanged (include returns isPreferred).
- ingredients/[id]/IngredientOrderSection.tsx: isPreferred in type, badge "Предпочитан", button "Направи предпочитан" (min-h-11).
- distributors/actions.ts: parse viber/category/deliveryDays/minOrderAmount, validation.
- distributors/new + [id]/page.tsx: 4 fields.
- prisma/seed.ts: isPreferred: true in upsert create (line 267); seed not run.
## Acceptance criteria
Seed + tsc/build: MET. All runtime criteria: CODE-ONLY, not run.
## Commands run (claimed)
tsc exit 0; grep isPreferred: seed.ts:267, actions.ts:92,231,235; build exit 0.
## Not done / unsure
No browser/DB test; no test rows created. Re-read only edit confirmations. Badge opacity classes unchecked. Leftover Python script in scratchpad (never ran).
## Blockers
None.
