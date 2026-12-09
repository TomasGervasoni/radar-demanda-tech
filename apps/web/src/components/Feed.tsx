"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { FeedSchema, type Feed as FeedData, type FeedItem, type TrackingStatus } from "@radar/shared";
import { apiFetch, OkSchema } from "@/lib/client";
import { ApplyTools } from "./ApplyTools";

// (Vercel instala con package-lock.json sincronizado.) Borrador de Ollama corregido: "Ver más" reemplazaba la lista en vez de agregar, usaba
// react-router-dom, estados de seguimiento inexistentes y un "pendiente" compartido por todos los botones.
const PAGE = 20;
const dateFormat = new Intl.DateTimeFormat("es", { dateStyle: "medium" });
const ACTIONS: { status: TrackingStatus; label: string }[] = [
  { status: "favorite", label: "Favorita" },
  { status: "applied", label: "Postulé" },
  { status: "discarded", label: "Descartar" },
];

const FILTERS: { value: TrackingStatus | null; label: string }[] = [
  { value: null, label: "Todas" },
  { value: "applied", label: "Postuladas" },
  { value: "favorite", label: "Favoritas" },
  { value: "discarded", label: "Descartadas" },
];

export function Feed() {
  const [filter, setFilter] = useState<TrackingStatus | null>(null);
  const [hideEnglishReq, setHideEnglishReq] = useState(false);
  const [feed, setFeed] = useState<FeedData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadingMore, setLoadingMore] = useState(false);
  const [saving, setSaving] = useState<string | null>(null); // "jobId:status" del botón que espera

  const load = useCallback(async (offset: number) => {
    setError(null);
    try {
      const page = await apiFetch(`/api/me/feed?limit=${PAGE}&offset=${offset}${filter === null ? "" : `&status=${filter}`}`, FeedSchema);
      setFeed((prev) => (prev === null || offset === 0 ? page : { ...page, items: [...prev.items, ...page.items] }));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos cargar las ofertas.");
    }
  }, [filter]);

  useEffect(() => {
    void load(0);
  }, [load]);

  const track = async (item: FeedItem, status: TrackingStatus) => {
    const next = item.tracking === status ? null : status; // tocar de nuevo lo desmarca
    setSaving(`${item.job.id}:${status}`);
    try {
      await apiFetch(`/api/me/tracking/${item.job.id}`, OkSchema, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ status: next }),
      });
      setFeed((prev) =>
        prev === null
          ? prev
          : {
              ...prev,
              items: (next === "discarded" && filter !== "discarded") || (filter !== null && next !== filter)
                ? prev.items.filter((i) => i.job.id !== item.job.id)
                : prev.items.map((i) => (i.job.id === item.job.id ? { ...i, tracking: next } : i)),
            },
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos guardar el seguimiento.");
    } finally {
      setSaving(null);
    }
  };

  const loadMore = async () => {
    setLoadingMore(true);
    await load(feed?.items.length ?? 0);
    setLoadingMore(false);
  };

  if (error !== null && feed === null) {
    return (
      <div role="alert" className="rounded-md border border-red-300 bg-red-50 p-4 text-sm text-red-800">
        <p>{error}</p>
        <button type="button" onClick={() => void load(0)} className="mt-2 underline">Reintentar</button>
      </div>
    );
  }

  if (feed === null) {
    return (
      <div aria-busy="true" aria-label="Cargando ofertas" className="space-y-3">
        {Array.from({ length: 4 }, (_, i) => <div key={i} className="h-28 animate-pulse rounded-lg bg-gray-200" />)}
      </div>
    );
  }

  if (!feed.hasCompetencies) {
    return (
      <p className="rounded-md border border-gray-200 bg-white p-4 text-sm">
        Cargá tus competencias para ver ofertas compatibles.{" "}
        <Link href="/perfil" className="font-medium text-emerald-800 underline">Ir a mi perfil</Link>
      </p>
    );
  }

  const total = feed.compatible + feed.almost;
  return (
    <div className="space-y-5">
      <ApplyTools onImported={() => void load(0)} />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p role="status" className="text-sm text-gray-700">
          <strong>{feed.compatible}</strong> recomendadas · <strong>{feed.almost}</strong> no recomendadas (te falta algo indispensable)
        </p>
        <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-1">
          <button type="button" aria-pressed={hideEnglishReq} onClick={() => setHideEnglishReq((v) => !v)}
            className={`rounded-full px-3 py-1 text-xs ${hideEnglishReq ? "bg-orange-600 text-white" : "border border-orange-400 text-orange-800"}`}>Ocultar las que piden inglés</button>
          {FILTERS.map((f) => (
            <button key={f.label} type="button" aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}
              className={`rounded-full px-3 py-1 text-xs ${filter === f.value ? "bg-gray-800 text-white" : "border border-gray-300 text-gray-700"}`}>{f.label}</button>
          ))}
        </div>
      </div>
      {error !== null && <p role="alert" className="text-sm text-red-700">{error}</p>}
      {feed.items.length === 0 && (
        <p className="text-sm text-gray-600">
          Todavía no hay ofertas donde cumplas lo indispensable. Mirá en <Link href="/perfil" className="underline">tu plan</Link> qué conviene aprender.
        </p>
      )}
      {feed.items.filter((i) => !(hideEnglishReq && i.requiresEnglish)).map((item) => (
        <article key={item.job.id} className="rounded-lg border border-gray-200 bg-white p-5">
          <div className="flex flex-wrap items-start justify-between gap-2">
            <h2 className="font-medium">
              <a href={item.job.originalUrl} target="_blank" rel="noopener noreferrer" className="text-emerald-800 hover:underline">
                {item.job.title}
              </a>
            </h2>
            <span className="flex gap-1">
            {item.requiresEnglish && <span className="rounded bg-orange-100 px-2 py-0.5 text-xs font-medium text-orange-900">Pide inglés</span>}
            <span className={`rounded px-2 py-0.5 text-xs font-medium ${item.coverage === 100 ? "bg-emerald-100 text-emerald-900" : "bg-red-100 text-red-900"}`}>
              {item.coverage === 100 ? "✓ Cumplís lo indispensable" : "No recomendada: te falta algo indispensable"}
            </span>
            </span>
          </div>
          <p className="mt-1 text-xs text-gray-600">
            {item.job.company ?? "Empresa sin nombre"} · vía {item.job.source.name} · {dateFormat.format(new Date(item.job.publishedAt))}
          </p>
          {item.coverage !== 100 && item.missing.length > 0 && <p className="mt-2 text-sm text-red-800">Te falta (indispensable): {item.missing.join(", ")}</p>}
          <p className="mt-1 text-xs text-gray-700">
            {item.notCompared.length > 0
              ? <><strong>Revisá en la oferta:</strong> {item.notCompared.join(", ")}.</>
              : "Se compara solo por palabras clave."}
          </p>
          {item.bonus.length > 0 && <p className="mt-1 text-xs text-gray-600">Además sumás: {item.bonus.join(", ")}</p>}
          {item.trackingNote !== null && <p className="mt-2 text-xs text-gray-600">Nota: {item.trackingNote}</p>}
          <div className="mt-4 flex gap-2">
            {ACTIONS.map(({ status, label }) => {
              const busy = saving === `${item.job.id}:${status}`;
              return (
                <button
                  key={status}
                  type="button"
                  aria-pressed={item.tracking === status}
                  disabled={saving !== null}
                  onClick={() => void track(item, status)}
                  className={`rounded border px-3 py-1 text-xs disabled:opacity-60 ${item.tracking === status ? "border-emerald-700 bg-emerald-700 text-white" : "border-gray-300 text-gray-700"}`}
                >
                  {busy ? "Guardando…" : label}
                </button>
              );
            })}
          </div>
        </article>
      ))}
      {feed.items.length < total && (
        <button type="button" onClick={() => void loadMore()} disabled={loadingMore} className="w-full rounded-md border border-gray-300 py-2 text-sm disabled:opacity-60">
          {loadingMore ? "Cargando…" : `Ver más (${total - feed.items.length} restantes)`}
        </button>
      )}
    </div>
  );
}
