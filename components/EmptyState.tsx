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
    <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card-alt px-6 py-16 text-center">
      <h3 className="text-lg font-medium text-fg">{title}</h3>
      <p className="mt-2 max-w-sm text-sm text-fg-muted">{description}</p>
      {actionLabel && actionHref && (
        <Link
          href={actionHref}
          className="mt-6 rounded-full bg-terracotta px-5 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-terracotta-dark transition-colors"
        >
          {actionLabel}
        </Link>
      )}
    </div>
  );
}
