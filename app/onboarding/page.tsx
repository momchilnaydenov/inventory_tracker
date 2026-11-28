import Link from "next/link";
import { db } from "@/lib/db";
import { getSessionUserId } from "@/lib/auth";
import { redirect } from "next/navigation";
import { Input, Label, PrimaryButton, SecondaryButton } from "@/components/ui";
import { CATEGORY_LABELS, UNIT_LABELS } from "@/lib/labels";
import { RESTAURANT_TYPES, templateFor } from "@/lib/onboarding/templates";
import { countCategories } from "@/lib/onboarding/counts";
import {
  addTemplateIngredients,
  completeOnboarding,
  goToStep,
  saveCategoryCount,
  saveDistributors,
  saveType,
  skipCategory,
} from "@/lib/onboarding/actions";

const STEP_TITLES = [
  "Тип заведение",
  "Начален списък",
  "Доставчици",
  "Първо преброяване",
  "Продажби",
  "Персонал",
  "Готово",
];
const LAST = STEP_TITLES.length - 1;

const card = "rounded-2xl border border-border bg-card p-5 shadow-sm";
const linkBtn =
  "inline-flex min-h-11 items-center justify-center rounded-full border border-border bg-white px-5 py-2.5 text-sm font-medium text-fg hover:bg-card-alt";

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string; cat?: string }>;
}) {
  const userId = await getSessionUserId();
  if (!userId) redirect("/login");
  const sp = await searchParams;
  const user = await db.user.findUnique({ where: { id: userId } });
  if (!user) redirect("/login");

  const parsed = sp.step !== undefined ? Number(sp.step) : user.onboardingStep;
  const step = Number.isInteger(parsed) ? Math.max(0, Math.min(LAST, parsed)) : 0;

  return (
    <div>
      <p className="text-lg font-semibold text-terracotta">🍽️ StockLine</p>
      <div className="mt-3 flex items-center justify-between text-xs text-fg-muted">
        <span>
          Стъпка {step + 1} от {STEP_TITLES.length}
        </span>
        <span>{STEP_TITLES[step]}</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-border">
        <div
          className="h-full rounded-full bg-terracotta transition-all"
          style={{ width: `${((step + 1) / STEP_TITLES.length) * 100}%` }}
        />
      </div>

      <div className="mt-5">
        {step === 0 && <TypeStep type={user.restaurantType} city={user.city} />}
        {step === 1 && <IngredientsStep userId={userId} type={user.restaurantType} />}
        {step === 2 && <DistributorsStep userId={userId} />}
        {step === 3 && <CountStep userId={userId} cat={Number(sp.cat) || 0} />}
        {step === 4 && <SalesStep />}
        {step === 5 && <StaffStep />}
        {step === 6 && <DoneStep />}
      </div>

      {step < LAST && (
        <div className="mt-5 flex items-center justify-between">
          {step > 0 ? (
            <Link href={`/onboarding?step=${step - 1}`} className="text-sm font-medium text-fg-muted hover:text-fg">
              ← Назад
            </Link>
          ) : (
            <span />
          )}
          <form action={goToStep.bind(null, step + 1)}>
            <button type="submit" className="min-h-11 px-3 text-sm font-medium text-fg-muted hover:text-fg">
              Пропусни →
            </button>
          </form>
        </div>
      )}
      {step === LAST && (
        <div className="mt-5">
          <Link href={`/onboarding?step=${step - 1}`} className="text-sm font-medium text-fg-muted hover:text-fg">
            ← Назад
          </Link>
        </div>
      )}
    </div>
  );
}

function TypeStep({ type, city }: { type: string | null; city: string | null }) {
  return (
    <form action={saveType} className={card}>
      <h1 className="text-xl font-semibold">Какво заведение имате?</h1>
      <p className="mt-1 text-sm text-fg-muted">Ще ви предложим подходящ списък със съставки.</p>
      <div className="mt-4 grid grid-cols-2 gap-2">
        {RESTAURANT_TYPES.map((t) => (
          <label key={t.value} className="cursor-pointer">
            <input
              type="radio"
              name="type"
              value={t.value}
              defaultChecked={(type ?? "restaurant") === t.value}
              required
              className="peer sr-only"
            />
            <span className="flex min-h-14 items-center gap-2 rounded-xl border border-border bg-white px-3 text-sm font-medium peer-checked:border-terracotta peer-checked:bg-terracotta/10 peer-focus-visible:ring-2 peer-focus-visible:ring-terracotta/40">
              <span className="text-xl">{t.emoji}</span>
              {t.label}
            </span>
          </label>
        ))}
      </div>
      <div className="mt-4">
        <Label>Град</Label>
        <Input name="city" defaultValue={city ?? "София"} autoComplete="address-level2" />
      </div>
      <PrimaryButton type="submit" className="mt-5 w-full">
        Напред
      </PrimaryButton>
    </form>
  );
}

async function IngredientsStep({ userId, type }: { userId: string; type: string | null }) {
  const tpl = templateFor(type);
  const existing = await db.ingredient.findMany({ where: { userId }, select: { name: true } });
  const have = new Set(existing.map((e) => e.name.trim().toLowerCase()));
  const groups = new Map<string, { i: number; name: string; unit: string; par: number }[]>();
  tpl.forEach((it, i) => {
    const g = groups.get(it.category) ?? [];
    g.push({ i, name: it.name, unit: it.unit, par: it.parLevel });
    groups.set(it.category, g);
  });
  return (
    <div className="flex flex-col gap-4">
      <form action={addTemplateIngredients} className={card}>
        <h1 className="text-xl font-semibold">Начален списък със съставки</h1>
        <p className="mt-1 text-sm text-fg-muted">
          Махнете отметката от това, което не използвате. Всичко може да се промени после.
        </p>
        {existing.length > 0 && (
          <p className="mt-2 text-xs text-fg-muted">
            Вече имате {existing.length} съставки — съществуващите няма да се дублират.
          </p>
        )}
        <div className="mt-4 flex flex-col gap-4">
          {[...groups.entries()].map(([cat, items]) => (
            <div key={cat}>
              <h2 className="text-xs font-semibold uppercase tracking-wide text-fg-muted">
                {CATEGORY_LABELS[cat as keyof typeof CATEGORY_LABELS] ?? cat}
              </h2>
              <div className="mt-1 divide-y divide-border rounded-xl border border-border bg-white">
                {items.map((it) => (
                  <label key={it.i} className="flex min-h-11 cursor-pointer items-center gap-3 px-3 py-2">
                    <input
                      type="checkbox"
                      name="t"
                      value={it.i}
                      defaultChecked={!have.has(it.name.toLowerCase())}
                      className="h-5 w-5 accent-terracotta"
                    />
                    <span className="flex-1 text-sm">{it.name}</span>
                    <span className="text-xs text-fg-muted">
                      {it.par} {UNIT_LABELS[it.unit as keyof typeof UNIT_LABELS]}
                    </span>
                  </label>
                ))}
              </div>
            </div>
          ))}
        </div>
        <PrimaryButton type="submit" className="mt-5 w-full">
          Добави избраните
        </PrimaryButton>
      </form>
      <div className={card}>
        <p className="text-sm font-medium">Или заредете от друго място</p>
        <div className="mt-3 flex flex-col gap-2 sm:flex-row">
          <Link href="/import" className={linkBtn}>
            📄 Качи Excel/CSV
          </Link>
          <Link href="/invoices/scan" className={linkBtn}>
            📷 Снимай фактура
          </Link>
        </div>
      </div>
    </div>
  );
}

function DistributorsStep({ userId: _u }: { userId: string }) {
  return (
    <form action={saveDistributors} className={card}>
      <h1 className="text-xl font-semibold">Вашите доставчици</h1>
      <p className="mt-1 text-sm text-fg-muted">До 3 доставчика сега — останалите можете да добавите по-късно.</p>
      <div className="mt-4 flex flex-col gap-5">
        {[0, 1, 2].map((i) => (
          <fieldset key={i} className="flex flex-col gap-2 rounded-xl border border-border bg-white p-3">
            <legend className="px-1 text-xs font-semibold text-fg-muted">Доставчик {i + 1}</legend>
            <Input name={`name${i}`} placeholder="Наименование" />
            <div className="grid grid-cols-2 gap-2">
              <Input name={`phone${i}`} type="tel" placeholder="Телефон" />
              <Input name={`viber${i}`} type="tel" placeholder="Вайбър" />
            </div>
            <Input name={`deliveryDays${i}`} placeholder="Дни за доставка (пр. Пон, Чет)" />
          </fieldset>
        ))}
      </div>
      <PrimaryButton type="submit" className="mt-5 w-full">
        Запази и напред
      </PrimaryButton>
    </form>
  );
}

async function CountStep({ userId, cat }: { userId: string; cat: number }) {
  const cats = await countCategories(userId);
  if (cats.length === 0) {
    return (
      <div className={card}>
        <h1 className="text-xl font-semibold">Първо преброяване</h1>
        <p className="mt-2 text-sm text-fg-muted">Първо добавете съставки, за да ги преброите.</p>
        <Link href="/onboarding?step=1" className={`${linkBtn} mt-4`}>
          Към съставките
        </Link>
      </div>
    );
  }
  const idx = Math.max(0, Math.min(cats.length - 1, cat));
  const category = cats[idx];
  const items = await db.ingredient.findMany({
    where: { userId, isActive: true, category: category as never },
    orderBy: { name: "asc" },
  });
  return (
    <form action={saveCategoryCount.bind(null, idx)} className={card}>
      <p className="text-xs text-fg-muted">
        Категория {idx + 1} от {cats.length}
      </p>
      <h1 className="text-xl font-semibold">
        {CATEGORY_LABELS[category as keyof typeof CATEGORY_LABELS] ?? category}
      </h1>
      <p className="mt-1 text-sm text-fg-muted">Въведете колко имате в момента. Празно = оставяме 0.</p>
      <div className="mt-4 flex flex-col gap-3">
        {items.map((ing) => (
          <div key={ing.id} className="flex items-center gap-3">
            <label htmlFor={`q-${ing.id}`} className="flex-1 text-sm font-medium">
              {ing.name}
            </label>
            <input
              id={`q-${ing.id}`}
              name={`qty_${ing.id}`}
              inputMode="decimal"
              placeholder="0"
              defaultValue={ing.currentQuantity > 0 ? String(ing.currentQuantity) : ""}
              className="min-h-14 w-28 rounded-xl border border-border bg-white px-3 text-right text-xl font-semibold focus:border-terracotta focus:outline-none focus:ring-2 focus:ring-terracotta/40"
            />
            <span className="w-8 text-sm text-fg-muted">{UNIT_LABELS[ing.unit]}</span>
          </div>
        ))}
      </div>
      <div className="mt-5 flex gap-2">
        <PrimaryButton type="submit" className="flex-1">
          {idx + 1 < cats.length ? "Запази и следваща" : "Запази и завърши"}
        </PrimaryButton>
        <SecondaryButton type="submit" formAction={skipCategory.bind(null, idx)} formNoValidate>
          Пропусни
        </SecondaryButton>
      </div>
    </form>
  );
}

function SalesStep() {
  return (
    <div className={card}>
      <h1 className="text-xl font-semibold">Продажби (по избор)</h1>
      <p className="mt-2 text-sm text-fg-muted">
        Прогнозата работи още от първия ден, ако качите история на продажбите. Колкото повече данни, толкова
        по-точни са препоръките какво и колко да поръчате.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Link href="/import" className={linkBtn}>
          📄 Качи продажби
        </Link>
        <form action={goToStep.bind(null, 5)}>
          <PrimaryButton type="submit" className="w-full">
            Напред
          </PrimaryButton>
        </form>
      </div>
    </div>
  );
}

function StaffStep() {
  return (
    <div className={card}>
      <h1 className="text-xl font-semibold">Персонал (по избор)</h1>
      <p className="mt-2 text-sm text-fg-muted">
        Добавете екипа си, за да следите графици и заплати на едно място.
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row">
        <Link href="/payroll/staff" className={linkBtn}>
          👥 Добави персонал
        </Link>
        <form action={goToStep.bind(null, 6)}>
          <PrimaryButton type="submit" className="w-full">
            Напред
          </PrimaryButton>
        </form>
      </div>
    </div>
  );
}

function DoneStep() {
  return (
    <div className={`${card} text-center`}>
      <p className="text-4xl">🎉</p>
      <h1 className="mt-2 text-xl font-semibold">Готово!</h1>
      <p className="mt-2 text-sm text-fg-muted">
        Настройката е завършена. Вижте първата си препоръка за поръчка.
      </p>
      <form action={completeOnboarding} className="mt-5 flex flex-col gap-2">
        <PrimaryButton type="submit" name="to" value="order" className="w-full">
          🛒 Към първата поръчка
        </PrimaryButton>
        <SecondaryButton type="submit" name="to" value="home" className="w-full">
          Към таблото
        </SecondaryButton>
      </form>
    </div>
  );
}
