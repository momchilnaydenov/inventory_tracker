# Inventory Tracker — Claude Code Build Instructions

## What You Are Building

A **mobile-first Bulgarian restaurant inventory and purchasing assistant** — a web PWA that answers one question every day: *"What should I order, from whom, and how urgent is it?"*

This is the MVP. Build only what is listed here. Do not add features not specified.

The Next.js project is already initialized in this folder. Install missing dependencies as needed.

---

## Self-Check Loop Instruction

After completing each phase, run ALL of the following checks before proceeding:
1. `npx tsc --noEmit` — zero TypeScript errors
2. `npm run build` — build succeeds
3. Manually verify every new page renders without crashing
4. Verify every new database query returns correct data

If any check fails, fix it and re-run all checks. A phase is not done until all checks pass. Keep looping until the entire app is complete and every phase passes all checks.

---

## Tech Stack

| Layer | Choice |
|---|---|
| Framework | Next.js 14 (App Router) — already initialized |
| UI | Tailwind CSS + shadcn/ui |
| Database + Auth | Supabase (PostgreSQL + Supabase Auth) |
| PDF export | `@react-pdf/renderer` |
| CSV parsing | `papaparse` |
| Charts | `recharts` |
| Language | Bulgarian throughout all UI |

Install dependencies:
```bash
npm install @supabase/supabase-js @supabase/ssr papaparse recharts @react-pdf/renderer
npm install @types/papaparse --save-dev
npx shadcn@latest init
npx shadcn@latest add button card input label select badge dialog sheet tabs toast
```

---

## Environment Variables

Create `.env.local` at root:
```
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_anon_key
```

Ask the user for these values — they come from Supabase project dashboard → Settings → API.

---

## Database Schema

Run this SQL in the Supabase SQL editor before starting Phase 2:

```sql
create extension if not exists "uuid-ossp";

create table if not exists restaurants (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid references auth.users(id) on delete cascade,
  city text,
  created_at timestamptz default now()
);

create type ingredient_category as enum (
  'meat', 'vegetables', 'dairy', 'beverages', 'frozen',
  'dry_goods', 'bakery', 'cleaning', 'other'
);

create table if not exists ingredients (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid references restaurants(id) on delete cascade,
  name text not null,
  unit text not null,
  category ingredient_category default 'other',
  par_level float not null default 0,
  lead_time_days int default 1,
  cover_days int default 7,
  is_active boolean default true,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists suppliers (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid references restaurants(id) on delete cascade,
  name text not null,
  contact_name text,
  phone text,
  email text,
  viber text,
  category ingredient_category,
  delivery_days text,
  min_order_amount float,
  notes text,
  is_active boolean default true,
  created_at timestamptz default now()
);

create table if not exists ingredient_suppliers (
  id uuid primary key default gen_random_uuid(),
  ingredient_id uuid references ingredients(id) on delete cascade,
  supplier_id uuid references suppliers(id) on delete cascade,
  price_per_unit float,
  is_preferred boolean default false,
  notes text,
  updated_at timestamptz default now(),
  unique (ingredient_id, supplier_id)
);

create table if not exists stock_counts (
  id uuid primary key default gen_random_uuid(),
  ingredient_id uuid references ingredients(id) on delete cascade,
  restaurant_id uuid references restaurants(id) on delete cascade,
  quantity float not null,
  counted_at timestamptz default now(),
  notes text
);

create table if not exists purchase_orders (
  id uuid primary key default gen_random_uuid(),
  restaurant_id uuid references restaurants(id) on delete cascade,
  supplier_id uuid references suppliers(id) on delete cascade,
  status text default 'draft' check (status in ('draft', 'sent', 'received')),
  total_estimated float,
  notes text,
  sent_at timestamptz,
  created_at timestamptz default now()
);

create table if not exists purchase_order_items (
  id uuid primary key default gen_random_uuid(),
  order_id uuid references purchase_orders(id) on delete cascade,
  ingredient_id uuid references ingredients(id),
  quantity_suggested float not null,
  quantity_ordered float,
  unit text not null,
  price_per_unit float,
  total_price float
);

create index on stock_counts (ingredient_id, counted_at desc);
create index on stock_counts (restaurant_id, counted_at desc);
create index on ingredients (restaurant_id, is_active);
create index on purchase_orders (restaurant_id, status);

alter table restaurants enable row level security;
alter table ingredients enable row level security;
alter table suppliers enable row level security;
alter table ingredient_suppliers enable row level security;
alter table stock_counts enable row level security;
alter table purchase_orders enable row level security;
alter table purchase_order_items enable row level security;

create policy "owner_all" on restaurants for all using (owner_id = auth.uid());
create policy "owner_all" on ingredients for all using (
  restaurant_id in (select id from restaurants where owner_id = auth.uid())
);
create policy "owner_all" on suppliers for all using (
  restaurant_id in (select id from restaurants where owner_id = auth.uid())
);
create policy "owner_all" on ingredient_suppliers for all using (
  ingredient_id in (
    select id from ingredients where restaurant_id in (
      select id from restaurants where owner_id = auth.uid()
    )
  )
);
create policy "owner_all" on stock_counts for all using (
  restaurant_id in (select id from restaurants where owner_id = auth.uid())
);
create policy "owner_all" on purchase_orders for all using (
  restaurant_id in (select id from restaurants where owner_id = auth.uid())
);
create policy "owner_all" on purchase_order_items for all using (
  order_id in (
    select id from purchase_orders where restaurant_id in (
      select id from restaurants where owner_id = auth.uid()
    )
  )
);
```

---

## Core Business Logic

### Days Left Calculation
```
average_daily_usage = total_consumed_last_14_days / 14
days_left = current_stock / average_daily_usage
```
- `current_stock` = quantity from the most recent stock_count row for this ingredient
- `total_consumed_last_14_days` = sum of all decreases between consecutive stock count entries over the last 14 days (ignore increases — those are restocking events, not consumption)

### Risk Color Coding
- 🔴 Red: `days_left <= lead_time_days` — will run out before next delivery
- 🟡 Yellow: `days_left <= lead_time_days + 2` — approaching risk
- 🟢 Green: `days_left > lead_time_days + 2` — safe
- ⚫ Grey: no stock counts in the last 14 days (new ingredient, no baseline)

### Suggested Order Quantity
```
suggested_qty = max(
  (cover_days * average_daily_usage) - current_stock,
  par_level - current_stock,
  0
)
```

---

## Pages and Features

### Auth
- `/login` — email + password, Bulgarian labels
- `/register` — create account + restaurant name; on first login, auto-create a `restaurants` row
- `middleware.ts` — redirect all unauthenticated users to `/login`

### Dashboard `/`
Three summary tiles at top:
- **Поръчки за днес** — number of distinct suppliers with at least one red/yellow ingredient
- **Рискови съставки** — total count of red + yellow ingredients
- **Потенциален отпадък** — count of ingredients where `current_stock > 2 × (average_daily_usage × 7)`

Risk list below tiles, sorted red → yellow:
- Name, current stock + unit, days-left badge (color-coded), suggested order qty
- Tap row → ingredient detail

### Ingredients `/ingredients`
- List with risk badges, category filter tabs, search bar
- FAB → add ingredient
- Tap row → `/ingredients/[id]`

**Form fields:** Наименование*, Единица (кг/л/бр/оп/г/мл)*, Категория*, Минимален запас (пар)*, Дни покритие (default 7), Срок на доставка в дни (default 1), Предпочитан доставчик (select), Цена/единица

**Detail view `/ingredients/[id]`:**
- Name + category + risk badge
- Current stock large number (color-coded)
- Days left badge
- Bar chart of last 14 stock counts (recharts BarChart)
- Last 5 count history with timestamps
- Linked suppliers table (name, price, preferred flag)
- "Добави наличност" button → inline count entry

### Stock Count `/stock`
- Tabs: **Всички** / **Само рискови**
- Each ingredient row: name + last count + unit + number input
- Grouped by category
- One submit button → saves stock_count rows for all changed values
- Confirm dialog before submitting

### Suppliers `/suppliers`
- List, FAB to add, tap to edit
- Fields: Наименование*, Лице за контакт, Телефон, Вайбър, Имейл, Категория, Дни за доставка, Минимална поръчка (лв), Бележки

### Smart Order `/orders/new`
1. Collect all red + yellow ingredients
2. Group by preferred supplier; ungrouped → "Без доставчик" section
3. One card per supplier:
   - Header: name, phone, viber
   - Editable rows: ingredient, suggested qty (editable), unit, price, line total
   - Card subtotal
4. Action buttons per card:
   - **Имейл** → `mailto:` with pre-filled Bulgarian order text
   - **Вайбър** → `viber://chat?number=PHONE` with formatted order text
   - **Свали PDF** → generate + download purchase order PDF
   - **Копирай** → copy formatted order to clipboard

Email template:
```
До: [Supplier Name]
Относно: Поръчка [DD.MM.YYYY]

Здравейте,

Моля да ни изпратите следните продукти:

[ingredient] — [qty] [unit]
...

Моля потвърдете получаването на поръчката.

С уважение,
[Restaurant Name]
```

"Потвърди всички поръчки" → saves each group as a `purchase_order` with status `sent`.

### Order History `/orders`
- List newest first, filter by supplier + status
- Tap → detail view with line items
- "Маркирай като получена" → updates status to `received`

### CSV Import `/import`
Expected CSV format:
```
Наименование,Единица,Категория,Наличност,Пар
Пилешко бутче,кг,meat,15.5,10
```
Steps: file upload → preview + column mapping UI → import → summary (X created, Y updated, Z skipped)

### Settings `/settings`
- Restaurant name + city (editable)
- Account email (read-only)
- Change password form
- Sign out button

---

## Navigation

Fixed bottom bar (mobile):
1. 🏠 Начало `/`
2. 📦 Наличности `/stock`
3. 🛒 **Поръчай** `/orders/new` — center, larger, accent color
4. 🥩 Съставки `/ingredients`
5. 🚚 Доставчици `/suppliers`

---

## Mobile-First UI Rules

- Touch targets: 44px minimum height
- Input font size: 16px minimum (prevents iOS auto-zoom)
- Bottom nav: fixed, always visible
- No horizontal scroll tables on mobile — use cards
- Color badges must include text labels (not color-only for accessibility)
- Use `loading.tsx` and `error.tsx` for every route segment
- Add `public/manifest.json` + viewport meta tag for PWA installability

---

## Build Phases

### Phase 1 — Foundation
Install all deps → Supabase client (browser + SSR) → `middleware.ts` → `/login` + `/register` → bottom nav layout → restaurant auto-create on first login
**Self-check:** register → login → dashboard shell visible with bottom nav

### Phase 2 — Core Data
Ingredients CRUD → Suppliers CRUD → ingredient-supplier linking on detail page
**Self-check:** create ingredient + supplier → link with price → see on detail view

### Phase 3 — Stock Counting
Stock count page (all + risk-only tabs) → days-left utility function → risk color coding applied everywhere
**Self-check:** enter count → days-left recalculates → risk colors update

### Phase 4 — Dashboard
Three tiles with real data → risk list → ingredient detail with recharts chart
**Self-check:** tiles show correct numbers → chart renders last 14 counts

### Phase 5 — Smart Orders
Order generation → grouped card UI → mailto + viber + PDF + clipboard → save to DB
**Self-check:** generate order from red ingredients → PDF downloads → email opens pre-filled → saves to history

### Phase 6 — History + CSV Import
Order history + detail + mark received → CSV import with column mapping
**Self-check:** import sample CSV → ingredients appear → stock counts visible

### Phase 7 — Polish + PWA
Loading/empty states (Bulgarian copy) → toasts → PWA manifest → `npm run build` zero errors → full flow test
**Final self-check:** register → add ingredients → count stock → generate order → PDF → confirm → view in history

---

## Out of Scope (Do Not Build)
- Recipe mapping (menu items → ingredients)
- POS API integrations (IncoPOS, Servio)
- Automated push/email/Viber notifications
- Distributor marketplace or ratings
- Price history analytics
- Multi-location support
- Multi-user / staff roles
- Demand forecasting from reservations
