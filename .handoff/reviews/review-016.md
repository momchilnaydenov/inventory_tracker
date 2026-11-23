# Review 016 — ACCEPT (architect, 2026-10-22)

## Scope
`find -newer task-016.md` (pruned node_modules/.next/.git/expo-app/generated): schema.prisma, new migration dir, migration_lock.toml (content unchanged: provider = "postgresql"), seed.ts, labels.ts, localize.ts. Plus PLAN.md / .claude/handoffs / report-016 / tsconfig.tsbuildinfo (not builder edits). No scope violation.
localize.ts `pack` translation was added on the builder's own initiative; harmless and consistent, accepted.

## Files read
- migration.sql: generated ALTERs exactly as specified (4 categories, pack, Distributor 4 cols, DistributorIngredient isPreferred, Ingredient 3 cols), then 15 rename UPDATEs matching INGREDIENT_TRANSLATIONS, then the isPreferred UPDATE. No new enum value referenced in UPDATEs.
- schema.prisma: additions present at lines 16, 26-29, 57-59, 79-82, 94; nothing removed.
- labels.ts: 4 category labels + pack "оп"; UNITS/CATEGORIES derive from Object.keys.
- seed.ts: ingredientData, supplies lists Bulgarian; grep for English ingredient names finds only dish names.
Deviation: used `migrate dev --create-only` then `migrate dev` instead of a single `migrate dev --name`. This is the correct way to append data SQL without a checksum mismatch. Accepted.

## Commands re-run by architect
- `npx prisma migrate status` -> "2 migrations found ... Database schema is up to date!" (matches report)
- Ingredient count 15; Distributor 3; names: Бекон, Брашно 00, Домати Рома, Зехтин, Краве масло, Кромид лук, Моцарела, Пилешко филе, Салата Ромен, Светла бира, Спагети, Телешка кайма, Течна сметана, Червено вино, Чесън
- DistributorIngredient isPreferred 15 of 15; Ingredient with defaults coverDays=7/leadTimeDays=1/isActive: 15
- `npx tsc --noEmit` -> exit 0, no output
- `npm run build` -> exit 0

## Browser (375px, dev server :3107)
- /ingredients list: 15 Bulgarian names render.
- /ingredients/new: unit select shows "оп"; category select shows Замразени, Хлебни изделия, Почистващи, Други.
- Submitting "бекон" (kg, meat) -> "Съставка с това наименование вече съществува"; DB count stays 15. Follow-up from 011-015 resolved.
- /ingredients/[Бекон id] renders (screenshot): 10.69 кг, chart, quick correction, audit log. Note: get_page_text returns the hidden loading.tsx fallback "Зареждане…" on this page; screenshot is authoritative.

## Observed, NOT caused by 016 (for later tasks)
- Quick-correction input shows float noise "10.680000000000001" (should round). -> Phase 3 stock work.
- Stock chart shows no visible bars for Бекон. -> Phase 4 chart check.
- Audit log line shows a raw id "Инфо: cmt96grak..." -> polish.
- seed.ts does not set isPreferred on fresh seed (builder flagged). -> fold into 017.

## Verdict: ACCEPT
