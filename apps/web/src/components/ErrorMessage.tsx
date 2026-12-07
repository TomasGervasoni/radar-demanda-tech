import { ApiError } from "@/lib/api";

/** Heurística 9: el error en lenguaje claro, con qué hacer. */
export function ErrorMessage({ error }: { error: unknown }) {
  const message = error instanceof ApiError ? error.message : "Algo salió mal al cargar los datos.";
  return (
    <p role="alert" className="rounded-md border border-red-200 bg-red-50 p-4 text-red-900">
      {message} Recargá la página en unos segundos.
    </p>
  );
}
