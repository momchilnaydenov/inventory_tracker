# Task 010: Audit Phase 2 (ingredients + suppliers CRUD), report only, NO code changes
Complexity: standard      Model: sonnet

## Goal
Find, by reading code, which CLAUDE.md Phase 2 requirements are met, partly met or missing for ingredients and suppliers, with file:line evidence. Phase 2 = "Ingredients CRUD -> Suppliers CRUD -> ingredient-supplier linking on the detail page".

## Context to read first (read ALL, list them in the report)
- CLAUDE.md  (sections: "Pages and Features" -> Ingredients, Suppliers; "Mobile-First UI Rules"; "Build Phases" -> Phase 2)
- prisma/schema.prisma  (models Ingredient, Distributor, DistributorIngredient; enums Unit, IngredientCategory)
- app/(app)/ingredients/page.tsx
- app/(app)/ingredients/IngredientsClient.tsx
- app/(app)/ingredients/new/page.tsx
- app/(app)/ingredients/actions.ts
- app/(app)/ingredients/[id]/page.tsx
- app/(app)/ingredients/[id]/IngredientOrderSection.tsx
- app/(app)/suppliers/page.tsx
- app/(app)/suppliers/new/page.tsx
- app/(app)/suppliers/[id]/page.tsx
- app/(app)/distributors/page.tsx
- app/(app)/distributors/new/page.tsx
- app/(app)/distributors/[id]/page.tsx
- app/(app)/distributors/actions.ts
- lib/labels.ts
- components/Sidebar.tsx and components/BottomNav.tsx  (only the links)

## Files to touch
- NONE. Do not modify any file.

## Questions to answer (each with file:line evidence; write UNKNOWN if the code does not answer)
INGREDIENTS
1. List/search/filter: does /ingredients show a list with risk badges, category filter and search? Is there an add button (FAB)? Does tapping a row go to /ingredients/[id]?
2. Create form: which fields exist vs CLAUDE.md (Наименование, Единица [кг/л/бр/оп/г/мл], Категория, Минимален запас, Дни покритие default 7, Срок на доставка default 1, Предпочитан доставчик, Цена/единица)? List each missing or extra field and the unit/category options offered.
3. Is there an EDIT and a DELETE (or deactivate) path for an ingredient? Where (file:line)? Does the schema have an is_active-like field?
4. Server-side validation in ingredients/actions.ts: required fields, negative numbers, empty name, duplicate names. Can any action throw an unhandled Prisma error?
5. Detail page vs CLAUDE.md: name+category+risk badge, big colour-coded stock number, days-left badge, 14-count bar chart, last 5 count history, linked suppliers table (name, price, preferred), "Добави наличност" inline entry. Mark each present / missing.
SUPPLIERS
6. Schema has `Distributor`, not `Supplier`. What do the /suppliers/* pages actually do (alias, redirect, separate implementation)? Which routes does the navigation link to?
7. Supplier fields vs CLAUDE.md (Наименование, Лице за контакт, Телефон, Вайбър, Имейл, Категория, Дни за доставка, Минимална поръчка, Бележки): present / missing for each, in the Distributor model and in the form.
8. Create / edit / delete for distributors: where, and with what validation? Unhandled error paths?
LINKING
9. How is an ingredient linked to a supplier with a price and a preferred flag (DistributorIngredient)? Can the user create/edit/remove that link in the UI? Where?
GENERAL
10. Mobile rules: touch targets >= 44px (min-h / h- classes on buttons and inputs in these pages), input font size >= 16px (the shared `Input` base uses `text-sm`: state whether this violates the rule), tables that would scroll horizontally on mobile.
11. Auth: does every server action in ingredients/actions.ts and distributors/actions.ts check the session (getSessionUserId / requireUserId) before writing?
12. Any TODO/FIXME/placeholder text in these files.

## Acceptance criteria
- [ ] All 12 questions answered with file:line evidence (or UNKNOWN).
- [ ] Final section "Gaps ranked": a numbered list of concrete gaps against CLAUDE.md Phase 2, most serious first, each one line.
- [ ] Zero files modified.

## Commands to verify
None required. Do NOT run npm/npx/node, do NOT start a server, do NOT touch the database.

## Do NOT
- Edit, create or delete any file. Guess. Fix anything you find (list it instead).

## Report
Return your report as your final message using the report format in your instructions, with the answers under an extra "## Answers" heading. (The architect files it.)
