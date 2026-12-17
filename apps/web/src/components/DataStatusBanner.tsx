import type { DataStatus } from "@radar/shared";

/** Procedencia y actualización de los datos visibles en el panel. */
export function DataStatusBanner({ status }: { status: DataStatus }) {
  return (
    <div className="flex flex-wrap items-center gap-x-5 gap-y-2 rounded-control border border-line bg-surface/70 px-4 py-3 text-xs text-secondary">
      <span className="font-medium text-foreground">
        Basado en {status.classifiedJobs.toLocaleString("es-AR")} ofertas clasificadas
      </span>
      {status.sources.map((source) => (
        <span key={source.slug} className="inline-flex items-center gap-2">
          <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-success" />
          {source.name} · {source.lastImportAt ? new Date(source.lastImportAt).toLocaleString("es-AR", { dateStyle: "medium", timeStyle: "short" }) : "sin importar todavía"}
        </span>
      ))}
      {status.pendingJobs > 0 && (
        <div className="flex w-full items-center gap-2 border-t border-line pt-2 text-warning">
          <span aria-hidden="true" className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-warning/30 border-t-warning" />
          <span role="status" aria-live="polite">
            La IA está clasificando {status.pendingJobs} ofertas nuevas: los números se actualizan solos.
          </span>
        </div>
      )}
    </div>
  );
}
