interface SkeletonListProps {
  rows?: number;
  label?: string;
}

export function SkeletonList({ rows = 6, label = "Cargando datos…" }: SkeletonListProps) {
  return (
    <div aria-busy="true" role="status" className="rounded-card border border-line bg-surface p-4 shadow-card sm:p-5">
      <div className="mb-4 flex items-center gap-2">
        <div aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-line border-t-accent" />
        <p className="text-sm text-secondary">{label}</p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        {Array.from({ length: rows }).map((_, index) => (
          <div key={index} aria-hidden="true" className="animate-pulse space-y-3 rounded-control bg-elevated/60 p-3">
            <div className="h-3 w-2/3 rounded bg-line-strong" />
            <div className="h-1.5 w-full rounded-full bg-line" />
          </div>
        ))}
      </div>
    </div>
  );
}
