import { AnimatedNumber } from "./AnimatedNumber";

export function StatCard({
  label,
  value,
  decimals = 0,
  prefix = "",
  suffix = "",
  accent = "text-terracotta",
}: {
  label: string;
  value: number;
  decimals?: number;
  prefix?: string;
  suffix?: string;
  accent?: string;
}) {
  return (
    <div className="rounded-2xl bg-card border border-border p-4 shadow-sm">
      <p className="text-sm text-fg-muted">{label}</p>
      <p className={`mt-1 text-3xl font-semibold tracking-tight ${accent}`}>
        <AnimatedNumber value={value} decimals={decimals} prefix={prefix} suffix={suffix} />
      </p>
    </div>
  );
}
