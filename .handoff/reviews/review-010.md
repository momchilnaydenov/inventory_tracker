# Review 010
Verdict: ACCEPT (audit)

## Spot-checks by the architect (all matched the builder's claims)
- components/ui.tsx:7 input base uses `text-sm` (below the 16px rule); no min-h on the shared buttons (:34, :48).
- schema.prisma: onDelete: Cascade only on DistributorIngredient (:83,84), RecipeIngredient (:105,106), InvoiceLineItem->Invoice (:133). StockMovement and InvoiceLineItem->Ingredient have no onDelete, so deleting an ingredient with those rows fails.
- suppliers/page.tsx:5, suppliers/new/page.tsx:4, suppliers/[id]/page.tsx:9 are plain redirects to /distributors.
- BottomNav.tsx:12 centre button -> /orders/purchase; :14 suppliers tab -> /distributors.
- IngredientsClient.tsx:46,52,59,98: English copy ("total items", "+ Add Ingredient", "Search...", "No ingredients match your filter.").
- grep for try|catch|confirm under app/(app)/ingredients: 0 matches (no error handling, no delete confirmation).
- Builder read all listed files except a few it declared unread (lib/stock.ts, StockChart.tsx, DistributorOrderSection.tsx); its claims about those are marked UNKNOWN, as it said.

## Not spot-checked
- Tailwind pixel heights (arithmetic, not measured), supplier-side linking, chart contents.

## Decision needed from the user before fixing (affects schema)
CLAUDE.md wants cover days, lead time, preferred supplier flag, Вайбър, category, delivery days, minimum order, "оп" unit and more categories. None exist in the database. Adding them needs a Prisma schema change and a migration on the live local database. Days-left risk (Phase 3) also depends on cover/lead time.
