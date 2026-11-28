import Link from "next/link";

export function EmptyState({
  title,
  description,
  actionLabel,
  actionHref,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  actionHref?: string;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card-alt px-6 py-12 text-center">
      <h2 className="text-base font-semibold text-fg">{title}</h2>
      <p className="mt-1 max-w-sm text-sm text-fg-muted">{description}</p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="mt-5 inline-flex min-h-11 items-center rounded-full bg-terracotta px-5 py-2.5 text-base font-medium text-white shadow-sm hover:bg-terracotta-dark transition-colors"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
