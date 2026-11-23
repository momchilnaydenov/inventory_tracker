(Filed by the architect; condensed from the builder's hand-back. Builder: sonnet, read-only audit, zero files modified. Not read by builder: lib/stock.ts, components/StockChart.tsx, distributors/[id]/DistributorOrderSection.tsx, lib/i18n/localize.ts.)

# Report 010: Phase 2 audit (ingredients + suppliers)
Status: DONE

## Baseline
App is Prisma single-tenant, not the CLAUDE.md Supabase schema. Ingredient (schema.prisma:44-61): name, unit, currentQuantity, parLevel, costPerUnit, category. No leadTimeDays, coverDays, isActive. Risk is par-based (calcRisk), not days-left. Stock counts are replaced by StockMovement (schema:149-161).

## Findings (claims to be spot-checked are marked [C])
- Ingredients list: search, category pills, risk badges with text, row tap to detail: OK. Add control is a header link, not FAB. English strings at IngredientsClient.tsx:46,52,59,77,98. [C]
- Create form has name, unit, category, current qty, par, cost. Missing: cover days, lead time, preferred supplier. Units kg,l,piece,g,ml: "оп" missing. Categories differ from spec (frozen/bakery/cleaning/other missing, "bar" extra). [C]
- Edit via details form on detail page; delete is hard delete with no confirm. Delete fails with unhandled FK error once StockMovement or InvoiceLineItem rows exist (no onDelete at schema:134,157). [C]
- actions.ts validation: only name/unit non-empty; no enum check, no NaN/negative checks, no duplicate check, no try/catch around Prisma. [C]
- Detail page: days-left badge missing; 20-movement log instead of last 5 counts; chart is a reconstructed balance; "Бърза корекция" sets an absolute quantity.
- /suppliers/* are redirects to /distributors/* (suppliers/page.tsx:5, new:4, [id]:9). Nav links go to /distributors. [C]
- Distributor model lacks Вайбър, Категория, Дни за доставка, Минимална поръчка. Delete has no confirm; fails with FK error if invoices exist (schema:119).
- Link ingredient-supplier: DistributorIngredient has lastPrice, no preferred flag. UI lists only UNLINKED distributors, so a linked price cannot be edited (IngredientOrderSection.tsx).
- Mobile: shared Input base is `text-sm` (14px, below the 16px rule) (components/ui.tsx:7) [C]; many controls under 44px (pills ~26px, "Премахни" ~24px, header links ~36px; arithmetic, not measured). BottomNav center goes to /orders/purchase (BottomNav.tsx:12). [C]
- Auth: every server action calls requireUser() first. Session only; no per-owner scoping, so any logged-in user can read and change all data.
- No TODO/FIXME found.

## Builder's ranked gaps (condensed)
1 data-model divergence (architect decision) | 2 ingredient fields cover/lead/active/preferred | 3 supplier fields | 4 no preferred flag + cannot edit linked price | 5 unit "оп" and categories | 6 weak validation, no error handling | 7 hard delete, no confirm, FK failures | 8 detail page vs spec | 9 mobile size rules | 10 FAB / search | 11 /suppliers stubs, nav target | 12 English strings, raw names | 13 minor.
