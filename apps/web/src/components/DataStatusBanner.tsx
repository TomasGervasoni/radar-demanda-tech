// Borrador generado por Ollama (qwen2.5-coder:7b), corregido por Claude.
import type { DataStatus } from "@radar/shared";

export function DataStatusBanner({ status }: { status: DataStatus }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 rounded-md border border-gray-200 bg-gray-50 p-3 text-xs text-gray-700">
      <span className="mr-2">
        Basado en {status.classifiedJobs.toLocaleString('es-AR')} ofertas clasificadas
      </span>
      {status.sources.map((source) => (
        <span key={source.slug}>
          {source.name} - {source.lastImportAt ? new Date(source.lastImportAt).toLocaleString('es-AR', { dateStyle: 'medium', timeStyle: 'short' }) : 'sin importar todavía'}
        </span>
      ))}
      {status.pendingJobs > 0 && (
        <div className="flex w-full items-center text-amber-800">
          <span aria-hidden="true" className="mr-2 inline-block h-3.5 w-3.5 animate-spin rounded-full border-2 border-amber-300 border-t-amber-700" />
          <span role="status" aria-live="polite">
            La IA está clasificando {status.pendingJobs} ofertas nuevas: los números se actualizan solos.
          </span>
        </div>
      )}
    </div>
  );
}

