import { ApiError } from "@/lib/api";

/** Heurística 9: el error en lenguaje claro, con qué hacer. */
export function ErrorMessage({ error }: { error: unknown }) {
  const message = error instanceof ApiError ? error.message : "Algo salió mal al cargar los datos.";
  return (
    <div role="alert" className="rounded-card border border-error/30 bg-error/10 p-4 text-sm text-error">
      <p className="font-medium">No pudimos cargar esta sección.</p>
      <p className="mt-1 text-secondary">{message} Recargá la página en unos segundos.</p>
    </div>
  );
}
