export const ALLERGENS: { key: string; label: string }[] = [
  { key: "gluten", label: "глутен" },
  { key: "dairy", label: "мляко" },
  { key: "eggs", label: "яйца" },
  { key: "nuts", label: "ядки" },
  { key: "fish", label: "риба" },
  { key: "soy", label: "соя" },
  { key: "celery", label: "целина" },
  { key: "mustard", label: "горчица" },
  { key: "sesame", label: "сусам" },
  { key: "sulphites", label: "сулфити" },
];

const LABELS = new Map(ALLERGENS.map((a) => [a.key, a.label]));

export function AllergenBadges({ allergens }: { allergens: string[] }) {
  const known = allergens.filter((a) => LABELS.has(a));
  if (known.length === 0) return null;
  return (
    <div className="flex flex-wrap gap-1" aria-label="Алергени">
      {known.map((a) => (
        <span
          key={a}
          className="inline-flex items-center gap-1 rounded-md border border-amber-300 bg-amber-50 px-1.5 py-0.5 text-[11px] font-medium text-amber-900"
        >
          <span aria-hidden>⚠</span>
          {LABELS.get(a)}
        </span>
      ))}
    </div>
  );
}
