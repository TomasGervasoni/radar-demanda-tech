"use client";

import { useCallback, useEffect, useState } from "react";
import { z } from "zod";
import { CompetencyRefSchema, RequirementGroupSchema, ReviewJobSchema } from "@radar/shared";
import type { RequirementGroup, ReviewJob } from "@radar/shared";
import { apiFetch } from "@/lib/client";

/** HU-03: el admin corrige los requisitos que la IA extrajo de una oferta. */
type Status = ReviewJob["status"];
type Ref = z.infer<typeof CompetencyRefSchema>;
interface DraftGroup { key: number; kind: RequirementGroup["kind"]; options: Ref[] }

const Jobs = z.array(ReviewJobSchema);
const Groups = z.array(RequirementGroupSchema);
const Refs = z.array(CompetencyRefSchema);
const STATUS_LABEL: Record<Status, string> = { needs_review: "Para revisar", classified: "Clasificadas", pending: "Sin clasificar" };

export function ReviewJobs() {
  const [status, setStatus] = useState<Status>("needs_review");
  const [jobs, setJobs] = useState<ReviewJob[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<ReviewJob | null>(null);

  const load = useCallback(async () => {
    setJobs(null);
    setError(null);
    try {
      setJobs(await apiFetch(`/api/admin/jobs?status=${status}`, Jobs));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos cargar las ofertas.");
    }
  }, [status]);

  useEffect(() => {
    void load();
  }, [load]);

  if (selected !== null) return <RequirementEditor job={selected} onBack={() => { setSelected(null); void load(); }} />;

  return (
    <div className="space-y-3">
      <div role="group" aria-label="Filtrar por estado" className="flex gap-2">
        {(Object.keys(STATUS_LABEL) as Status[]).map((s) => (
          <button key={s} type="button" aria-pressed={status === s} onClick={() => setStatus(s)}
            className={`rounded-full px-3 py-1 text-sm ${status === s ? "bg-emerald-700 text-white" : "bg-gray-100 text-gray-700"}`}>
            {STATUS_LABEL[s]}
          </button>
        ))}
      </div>
      {error !== null && <p role="alert" className="text-sm text-red-700">{error} <button type="button" onClick={() => void load()} className="underline">Reintentar</button></p>}
      {jobs === null && error === null && <div aria-busy="true" className="h-40 animate-pulse rounded bg-gray-200" />}
      {jobs?.length === 0 && <p className="text-sm text-gray-600">No hay ofertas en este estado.</p>}
      <ul className="divide-y divide-gray-200 rounded-md border border-gray-200 bg-white">
        {jobs?.map((job) => (
          <li key={job.id} className="flex items-center justify-between gap-3 px-3 py-2 text-sm">
            <span>
              {job.title} <span className="text-xs text-gray-500">· {job.source}{job.reviewedAt !== null && " · corregida"}</span>
            </span>
            <button type="button" onClick={() => setSelected(job)} className="shrink-0 rounded border border-gray-300 px-2 py-1 text-xs">Corregir</button>
          </li>
        ))}
      </ul>
    </div>
  );
}

let nextKey = 0;
const toDraft = (groups: RequirementGroup[]): DraftGroup[] =>
  groups.map((g) => ({ key: nextKey++, kind: g.kind, options: g.options.map(({ id, name, type }) => ({ id, name, type })) }));

function RequirementEditor({ job, onBack }: { job: ReviewJob; onBack: () => void }) {
  const [groups, setGroups] = useState<DraftGroup[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setGroups(toDraft(await apiFetch(`/api/admin/jobs/${job.id}/requirements`, Groups)));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos cargar los requisitos.");
    }
  }, [job.id]);

  useEffect(() => {
    void load();
  }, [load]);

  const update = (key: number, change: (g: DraftGroup) => DraftGroup | null) => {
    setSaved(false);
    setGroups((prev) => prev?.flatMap((g) => (g.key === key ? (change(g) ?? []) : [g])) ?? prev);
  };

  const save = async () => {
    if (groups === null) return;
    setSaving(true);
    setError(null);
    try {
      const body = groups.filter((g) => g.options.length > 0).map((g) => ({ kind: g.kind, competencyIds: g.options.map((o) => o.id) }));
      setGroups(toDraft(await apiFetch(`/api/admin/jobs/${job.id}/requirements`, Groups, {
        method: "PUT", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
      })));
      setSaved(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos guardar.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      <button type="button" onClick={onBack} className="text-sm underline">← Volver a la lista</button>
      <h3 className="font-medium">
        <a href={job.originalUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-800 hover:underline">{job.title}</a>
      </h3>
      <p className="text-xs text-gray-600">Cada fila es un requisito; varias opciones en una fila significan "una u otra".</p>
      {groups === null && error === null && <div aria-busy="true" className="h-32 animate-pulse rounded bg-gray-200" />}
      {groups?.map((g) => (
        <div key={g.key} className="rounded-md border border-gray-200 bg-white p-3">
          <div className="flex flex-wrap items-center gap-2">
            <select aria-label="Tipo de requisito" value={g.kind}
              onChange={(e) => update(g.key, (x) => ({ ...x, kind: e.target.value === "nice_to_have" ? "nice_to_have" : "required" }))}
              className="rounded border border-gray-300 px-2 py-1 text-xs">
              <option value="required">Indispensable</option>
              <option value="nice_to_have">Deseable</option>
            </select>
            {g.options.map((o) => (
              <span key={o.id} className="flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs">
                {o.name}
                <button type="button" aria-label={`Quitar ${o.name}`} onClick={() => update(g.key, (x) => ({ ...x, options: x.options.filter((y) => y.id !== o.id) }))}>×</button>
              </span>
            ))}
            {g.options.length < 6 && <CompetencyPicker onPick={(r) => update(g.key, (x) => (x.options.some((y) => y.id === r.id) ? x : { ...x, options: [...x.options, r] }))} />}
            <button type="button" onClick={() => update(g.key, () => null)} className="ml-auto text-xs text-red-700 underline">Quitar requisito</button>
          </div>
        </div>
      ))}
      {groups !== null && (
        <div className="flex flex-wrap items-center gap-3">
          <button type="button" onClick={() => { setSaved(false); setGroups((prev) => [...(prev ?? []), { key: nextKey++, kind: "required", options: [] }]); }}
            disabled={groups.length >= 20} className="rounded border border-gray-300 px-3 py-1 text-sm disabled:opacity-50">
            + Agregar requisito
          </button>
          <button type="button" onClick={() => void save()} disabled={saving} className="rounded bg-emerald-700 px-4 py-1 text-sm text-white disabled:opacity-60">
            {saving ? "Guardando y recalculando…" : "Guardar corrección"}
          </button>
          {saved && <span role="status" className="text-xs text-emerald-800">Guardado ✓ El panel público ya refleja el cambio.</span>}
        </div>
      )}
      {error !== null && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </div>
  );
}

function CompetencyPicker({ onPick }: { onPick: (r: Ref) => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Ref[]>([]);

  useEffect(() => {
    const q = query.trim();
    if (q === "") {
      setResults([]);
      return;
    }
    const timer = setTimeout(() => {
      apiFetch(`/api/competencies?q=${encodeURIComponent(q)}&limit=6`, Refs).then(setResults).catch(() => setResults([]));
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  return (
    <span className="relative">
      <input aria-label="Agregar opción" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="+ opción"
        className="w-28 rounded border border-gray-300 px-2 py-0.5 text-xs" />
      {results.length > 0 && (
        <ul className="absolute z-10 mt-1 w-48 rounded border border-gray-200 bg-white shadow">
          {results.map((r) => (
            <li key={r.id}>
              <button type="button" onClick={() => { onPick(r); setQuery(""); }} className="block w-full px-2 py-1 text-left text-xs hover:bg-emerald-50">{r.name}</button>
            </li>
          ))}
        </ul>
      )}
    </span>
  );
}
