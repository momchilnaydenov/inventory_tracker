# Task 017: Forms for the Phase 3 fields + one source of category labels + seed isPreferred
Complexity: standard (forms following existing patterns)   Project: medium   Step: 2   Model: sonnet   Effort: medium
Note: 9 files, above the usual 5, but each edit is small and mechanical, following an existing pattern. The user asked for one task (2026-10-22).

## Goal
Users can set the fields added in task 016 through the existing forms. Category names are the same everywhere (list, filters, forms). A fresh seed marks preferred suppliers.

## Context to read first
- AGENTS.md
- prisma/schema.prisma (models Ingredient, Distributor, DistributorIngredient — new fields from task 016)
- lib/labels.ts, lib/i18n/localize.ts
- components/ui.tsx, components/ActionForm.tsx
- app/(app)/ingredients/actions.ts
- app/(app)/ingredients/new/page.tsx
- app/(app)/ingredients/[id]/page.tsx
- app/(app)/ingredients/[id]/IngredientOrderSection.tsx
- app/(app)/distributors/actions.ts
- app/(app)/distributors/new/page.tsx
- app/(app)/distributors/[id]/page.tsx
- prisma/seed.ts (around the `db.distributorIngredient.upsert` near line 255)

## Files to touch
- lib/labels.ts (modify)
- app/(app)/ingredients/actions.ts (modify)
- app/(app)/ingredients/new/page.tsx (modify)
- app/(app)/ingredients/[id]/page.tsx (modify)
- app/(app)/ingredients/[id]/IngredientOrderSection.tsx (modify)
- app/(app)/distributors/actions.ts (modify)
- app/(app)/distributors/new/page.tsx (modify)
- app/(app)/distributors/[id]/page.tsx (modify)
- prisma/seed.ts (modify)
Only these. Anything else is out of scope.

## What to build
1. **Category labels, one source.** In lib/labels.ts, build `CATEGORY_LABELS` from the `bg` values of `INGREDIENT_CATEGORY_TRANSLATIONS` (localize.ts) instead of its own hard-coded strings. Keep the type `Record<IngredientCategory, string>` and keep `CATEGORIES` working. Result: the form select shows "Месо & Дроби", "Млечни продукти", etc., exactly like the list. Do not change localize.ts.
2. **Ingredient form (create + edit).** Add two number inputs in the existing style:
   - "Дни покритие" name `coverDays`, integer, min 1, default 7
   - "Срок на доставка (дни)" name `leadTimeDays`, integer, min 0, default 1
   In ingredients/actions.ts parse both. Reject a non-integer or out-of-range value with a Bulgarian ValidationError message (same pattern as parLevel), and save them on create and update. The edit form (inside the `<details>` on the detail page) must show the current values.
3. **Preferred supplier on create.** On /ingredients/new, add an optional select "Предпочитан доставчик" (name `preferredDistributorId`). Its options are all distributors ordered by name, plus an empty option "— няма —". When one is chosen, `createIngredient` also creates a DistributorIngredient with `isPreferred: true` and `lastPrice` = the entered cost per unit (or null). Do it in the same `db.$transaction` as the ingredient create, or right after it.
4. **Preferred supplier on the detail page.** In the linked-supplier rows of IngredientOrderSection, show a text badge "Предпочитан" on the preferred row. On the others, show a button "Направи предпочитан" (min height 44px). The button calls a new server action `setPreferredDistributor(ingredientId, distributorId)` in ingredients/actions.ts. That action sets `isPreferred=false` on all links of that ingredient, then `true` on the chosen one, in ONE `db.$transaction`, then calls `revalidatePath`. Pass it from page.tsx with `.bind(null, id)`, like `unlinkAction`. NEVER use an inline arrow defined in the server component (that crashed the page before, see review-011-015-browser). The page's query must select `isPreferred`.
5. **Distributor form (create + edit).** Add, in the existing style:
   - "Вайбър" `viber` (text, inputMode tel)
   - "Категория" `category` (select from CATEGORY_LABELS with an empty option "— няма —")
   - "Дни за доставка" `deliveryDays` (text, placeholder "напр. Пн, Ср, Пт")
   - "Минимална поръчка (лв)" `minOrderAmount` (number, min 0, step 0.01)
   In distributors/actions.ts `parse()`:
   - empty strings become null
   - category must be a valid IngredientCategory or null, otherwise a ValidationError
   - minOrderAmount: NaN or a negative value gives a Bulgarian ValidationError
   The edit page shows the current values.
6. **Seed.** In prisma/seed.ts, the DistributorIngredient upsert `create` sets `isPreferred: true` (each seed ingredient has one distributor). Do NOT run the seed.

All inputs keep 16px text (no `text-sm` on inputs/selects) and a minimum height of 44px. Use the components from components/ui.tsx.

## Acceptance criteria
- [ ] The category select on /ingredients/new shows the same text as the list page (e.g. "Месо & Дроби").
- [ ] Creating an ingredient with coverDays=5, leadTimeDays=2 and a preferred distributor saves those values, plus one DistributorIngredient row with isPreferred=true.
- [ ] coverDays=0 or 2.5 is rejected with a Bulgarian message on the form (not the error page).
- [ ] The edit form shows and saves coverDays/leadTimeDays.
- [ ] On the detail page, "Направи предпочитан" moves the badge; the DB has exactly one isPreferred=true row for that ingredient afterwards.
- [ ] The distributor create and edit forms save viber/category/deliveryDays/minOrderAmount; minOrderAmount=-1 is rejected with a Bulgarian message.
- [ ] seed.ts upsert create includes `isPreferred: true`.
- [ ] `npx tsc --noEmit` prints nothing; `npm run build` exits 0.

## Commands to verify
- `npx tsc --noEmit` -> no output
- `npm run build` -> exit 0
- `grep -n "isPreferred" prisma/seed.ts "app/(app)/ingredients/actions.ts"` -> matches in both

## Do NOT
- No schema or migration changes. Do not run `prisma migrate` or the seed.
- Do not add days-left or risk logic, the stock page, or order generation (that is Phase 3+).
- Do not touch tenancy (task 018). Do not install packages.
- Do not change localize.ts or the English locale strings.
- You may create test rows to check your work, but delete every one before you finish and say so in the report. Leave the 15 ingredients, 3 distributors and their prices unchanged.

## Report
Return your report as your final message using the report format in your instructions. (The architect files it.)
