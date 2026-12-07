"use client";

import { apiFetch, OkSchema } from "@/lib/client";
import { CompetencyRefSchema, CompetencyTypeSchema, PendingCompetencySchema, type PendingCompetency } from "@radar/shared";
import { z } from "zod";
import { useEffect, useCallback, useState } from "react";

// Borrador de Ollama corregido: redefinía los esquemas compartidos, usaba esquemas como tipos
// y ocultaba el mensaje de la API (por ejemplo "ya existe una competencia con ese nombre").
type Ref = z.infer<typeof CompetencyRefSchema>;
const message = (err: unknown, fallback: string) => (err instanceof Error ? err.message : fallback);

function PendingRow({ item, onDone }: { item: PendingCompetency; onDone: (id: number, message: string) => void }) {
  const [name, setName] = useState(item.name);
  const [type, setType] = useState(item.type);
  const [mergeOpen, setMergeOpen] = useState(false);
  const [mergeQuery, setMergeQuery] = useState("");
  const [mergeResults, setMergeResults] = useState<Ref[]>([]);
  const [action, setAction] = useState<"approve" | "merge" | "reject" | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (mergeQuery.trim() === "") {
      setMergeResults([]);
      return;
    }
    {
      const timeoutId = setTimeout(async () => {
        try {
          const results = await apiFetch("/api/competencies?q=" + encodeURIComponent(mergeQuery), CompetencyRefSchema.array());
          setMergeResults(results);
        } catch (error) {
          setError(message(error, "Error al buscar competencias"));
        }
      }, 250);

      return () => clearTimeout(timeoutId);
    }
  }, [mergeQuery]);

  const handleApprove = useCallback(async () => {
    setAction("approve");
    try {
      await apiFetch("/api/admin/competencies/" + item.id + "/approve", OkSchema, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, type }) });
      onDone(item.id, "Aprobada: " + item.name);
    } catch (error) {
      setError(message(error, "Error al aprobar competencia"));
    } finally {
      setAction(null);
    }
  }, [item, name, type, onDone]);

  const handleMerge = useCallback(async (intoId: number) => {
    setAction("merge");
    try {
      await apiFetch("/api/admin/competencies/" + item.id + "/merge", OkSchema, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ intoId }) });
      onDone(item.id, "Fusionada: " + item.name);
    } catch (error) {
      setError(message(error, "Error al fusionar competencia"));
    } finally {
      setAction(null);
    }
  }, [item, onDone]);

  const handleReject = useCallback(async () => {
    if (window.confirm("¿Descartar " + item.name + "? Se quita de todas las ofertas.")) {
      setAction("reject");
      try {
        await apiFetch("/api/admin/competencies/" + item.id, OkSchema, { method: "DELETE" });
        onDone(item.id, "Descartada: " + item.name);
      } catch (error) {
        setError(message(error, "Error al descartar competencia"));
      } finally {
        setAction(null);
      }
    }
  }, [item, onDone]);

  return (
    <div className="border rounded p-4 shadow flex flex-col space-y-2">
      {error && <p role="alert" className="text-red-600">{error}</p>}
      <input type="text" value={name} onChange={e => setName(e.target.value)} maxLength={40} disabled={action !== null} className="border rounded p-2" />
      <select value={type} onChange={(e) => { const parsed = CompetencyTypeSchema.safeParse(e.target.value); if (parsed.success) setType(parsed.data); }} disabled={action !== null} className="border rounded p-2">
        <option value="technology">Tecnología</option>
        <option value="soft_skill">Habilidad blanda</option>
        <option value="certification">Certificación</option>
        <option value="evidence">Evidencia</option>
      </select>
      <p>{item.uses} usos</p>
      <div className="flex space-x-2">
        <button onClick={handleApprove} disabled={action !== null} className="bg-emerald-500 text-white disabled:bg-gray-300 disabled:text-gray-500 rounded px-2 py-1" aria-busy={action === "approve"}>
          {action === "approve" ? "Aprobando…" : "Aprobar"}
        </button>
        <button onClick={() => setMergeOpen((open) => !open)} aria-expanded={mergeOpen} disabled={action !== null} className="bg-emerald-500 text-white disabled:bg-gray-300 disabled:text-gray-500 rounded px-2 py-1" aria-busy={action === "merge"}>
          {action === "merge" ? "Fusionando…" : "Fusionar con…"}
        </button>
        <button onClick={handleReject} disabled={action !== null} className="bg-red-500 text-white disabled:bg-gray-300 disabled:text-gray-500 rounded px-2 py-1" aria-busy={action === "reject"}>
          {action === "reject" ? "Descartando…" : "Descartar"}
        </button>
      </div>
      {mergeOpen && (
        <div className="flex flex-col space-y-1">
          <input type="search" aria-label={`Buscar con qué fusionar ${item.name}`} placeholder="Buscar en el catálogo…" value={mergeQuery} onChange={(e) => setMergeQuery(e.target.value)} className="rounded border p-2 text-sm" />
          {mergeQuery.trim() !== "" && mergeResults.length === 0 && <p className="text-xs text-gray-500">Sin resultados en el catálogo aprobado.</p>}
          {mergeResults.map(result => (
            <button key={result.id} onClick={() => handleMerge(result.id)} disabled={action !== null} className="bg-amber-500 text-white disabled:bg-gray-300 disabled:text-gray-500 rounded px-2 py-1">
              {result.name}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function PendingCompetencies() {
  const [items, setItems] = useState<PendingCompetency[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [status, setStatus] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    try {
      setItems(await apiFetch("/api/admin/competencies/pending", z.array(PendingCompetencySchema)));
    } catch (err) {
      setError(message(err, "No pudimos cargar las competencias pendientes."));
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const handleDone = useCallback((id: number, text: string) => {
    setItems((prev) => prev?.filter((item) => item.id !== id) ?? prev);
    setStatus(text);
  }, []);

  return (
    <div className="space-y-4">
      <p className="text-sm text-gray-600">
        Nombres que la IA encontró y no están en el catálogo. Aprobalos, fusionalos con uno existente o descartalos.
      </p>
      {status !== null && <p role="status" className="text-sm text-emerald-800">{status} ✓</p>}
      {error !== null && (
        <p role="alert" className="text-sm text-red-700">
          {error} <button type="button" onClick={() => void load()} className="underline">Reintentar</button>
        </p>
      )}
      {items === null && error === null && <div aria-busy="true" className="h-40 animate-pulse rounded bg-gray-200" />}
      {items?.length === 0 && <p className="text-sm text-gray-600">No hay competencias pendientes.</p>}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
        {items?.map((item) => <PendingRow key={item.id} item={item} onDone={handleDone} />)}
      </div>
    </div>
  );
}
