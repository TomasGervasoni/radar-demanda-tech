"use client";

import { useState, type FormEvent } from "react";
import { AskResultSchema, type AskResult } from "@radar/shared";
import { apiFetch, ApiError } from "@/lib/client";

export function AskJobs() {
  const [question, setQuestion] = useState("");
  const [result, setResult] = useState<AskResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [unauthorized, setUnauthorized] = useState(false);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setUnauthorized(false);
    setResult(null);
    try {
      const response = await apiFetch("/api/ask", AskResultSchema, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question }),
      });
      setResult(response);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos buscar en las ofertas.");
      setUnauthorized(err instanceof ApiError && err.status === 401);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={(event) => void submit(event)} className="space-y-3">
        <label htmlFor="job-question" className="block text-sm font-medium text-gray-800">Tu pregunta</label>
        <textarea
          id="job-question"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={300}
          placeholder="¿Qué piden las ofertas de Forward Deployed Engineer remotas?"
          required
          className="min-h-28 w-full rounded-md border border-gray-300 p-3 text-sm"
        />
        <button type="submit" disabled={loading || question.trim().length < 3}
          className="rounded-md bg-emerald-800 px-4 py-2 text-sm font-medium text-white disabled:opacity-60">
          {loading ? "Buscando…" : "Preguntar"}
        </button>
      </form>
      {loading && <div aria-busy="true" aria-label="Buscando en las ofertas" className="space-y-3">
        <div className="h-5 animate-pulse rounded bg-gray-200" />
        <div className="h-5 w-3/4 animate-pulse rounded bg-gray-200" />
      </div>}
      {error !== null && <div>
        <p role="alert" className="text-sm text-red-700">{error}</p>
        {unauthorized && <a href="/cuenta" className="text-sm font-medium text-emerald-800 underline">Ingresar</a>}
      </div>}
      {result !== null && <section aria-live="polite" className="space-y-3">
        <p className="whitespace-pre-line">{result.answer}</p>
        {!result.usedLlm && <p className="text-xs text-gray-600">Resumen sin IA (el asistente de IA no está disponible ahora)</p>}
        <div>
          <h2 className="font-medium">Ofertas consultadas</h2>
          {result.sources.length === 0 ? <p className="mt-1 text-sm text-gray-600">No se consultaron ofertas.</p> :
            <ul className="mt-1 list-inside list-disc space-y-1 text-sm">
              {result.sources.map((source) => <li key={source.id}>
                <a href={source.url} target="_blank" rel="noopener noreferrer" className="text-emerald-800 hover:underline">
                  {source.title} · {source.company ?? "Empresa sin nombre"} · vía {source.source}
                </a>
              </li>)}
            </ul>}
        </div>
      </section>}
    </div>
  );
}
