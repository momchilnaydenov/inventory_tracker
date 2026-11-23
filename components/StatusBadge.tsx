export type StockStatus = "healthy" | "low" | "critical";

const styles: Record<StockStatus, string> = {
  healthy: "bg-sage/15 text-sage-dark",
  low: "bg-amber/15 text-amber-dark",
  critical: "bg-brick/15 text-brick-dark",
};

const labels: Record<StockStatus, string> = {
  healthy: "In stock",
  low: "Low",
  critical: "Critical",
};

export function StatusBadge({ status }: { status: StockStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}
