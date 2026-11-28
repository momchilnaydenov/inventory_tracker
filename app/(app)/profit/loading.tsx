export default function Loading() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-terracotta" />
      <p className="text-sm text-fg-muted">Зареждане…</p>
    </div>
  );
}
