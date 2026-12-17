"use client";

import { useCallback, useEffect, useId, useState } from "react";
import { z } from "zod";
import { CompetencyRefSchema, planPhrase, ProgressSchema, UserCompetencySchema } from "@radar/shared";
import type { PlanStep, Progress, UserCompetency } from "@radar/shared";
import { apiFetch } from "@/lib/client";
import { CvImport } from "./CvImport";
import { RoleFitPanel } from "./RoleFitPanel";

// Borrador de Ollama corregido: usaba alert() en vez de estado visible, el debounce no se
// cancelaba, llamaba funciones fuera de alcance y redefinía a mano los tipos compartidos.
type Ref = z.infer<typeof CompetencyRefSchema>;
const UserCompetencies = z.array(UserCompetencySchema);
const Refs = z.array(CompetencyRefSchema);
const usd = new Intl.NumberFormat("es", { style: "currency", currency: "USD", maximumFractionDigits: 0 });
const TYPE_LABEL: Record<Ref["type"], string> = {
  technology: "Tecnología", soft_skill: "Habilidad blanda", certification: "Certificación", evidence: "Evidencia",
};

export function MyProfile() {
  const [editorKey, setEditorKey] = useState(0);
  const [fitKey, setFitKey] = useState(0);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [progressError, setProgressError] = useState<string | null>(null);

  const loadProgress = useCallback(async () => {
    setProgressError(null);
    try {
      setProgress(await apiFetch("/api/me/progress", ProgressSchema));
    } catch (err) {
      setProgressError(err instanceof Error ? err.message : "No pudimos calcular tu avance.");
    }
  }, []);

  useEffect(() => {
    void loadProgress();
  }, [loadProgress]);

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <CvImport onImported={() => { setEditorKey((k) => k + 1); setFitKey((k) => k + 1); void loadProgress(); }} />
      <CompetencyEditor key={editorKey} onSaved={() => { void loadProgress(); setFitKey((k) => k + 1); }} />
      <ProgressPanel progress={progress} error={progressError} onRetry={() => void loadProgress()} />
      <RoleFitPanel refreshKey={fitKey} />
    </div>
  );
}

function CompetencyEditor({ onSaved }: { onSaved: () => void }) {
  const listId = useId();
  const [items, setItems] = useState<UserCompetency[] | null>(null);
  const [dirty, setDirty] = useState(false);
  const [status, setStatus] = useState<"idle" | "saving" | "saved">("idle");
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Ref[] | null>(null);
  const [searching, setSearching] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setItems(await apiFetch("/api/me/competencies", UserCompetencies));
    } catch (err) {
      setError(err instanceof Error ? err.message : "No pudimos cargar tus competencias.");
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  // Búsqueda con debounce: espera 250 ms sin teclear antes de consultar el catálogo.
  useEffect(() => {
    const q = query.trim();
    if (q === "") {
      setResults(null);
      return;
    }
    setSearching(true);
    const timer = setTimeout(() => {
      apiFetch(`/api/competencies?q=${encodeURIComponent(q)}`, Refs)
        .then(setResults)
        .catch(() => setResults([]))
        .finally(() => setSearching(false));
    }, 250);
    return () => clearTimeout(timer);
  }, [query]);

  const add = (competency: Ref) => {
    setItems((prev) => (prev === null || prev.some((i) => i.competency.id === competency.id) ? prev : [...prev, { competency, evidenceUrl: null }]));
    setDirty(true);
    setStatus("idle");
    setQuery("");
  };

  const remove = (id: number) => {
    setItems((prev) => prev?.filter((i) => i.competency.id !== id) ?? prev);
    setDirty(true);
    setStatus("idle");
  };

  const save = async () => {
    if (items === null) return;
    setStatus("saving");
    setError(null);
    try {
      const saved = await apiFetch("/api/me/competencies", UserCompetencies, {
        method: "PUT",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(items.map((i) => ({ competencyId: i.competency.id, evidenceUrl: i.evidenceUrl }))),
      });
      setItems(saved);
      setDirty(false);
      setStatus("saved");
      onSaved();
    } catch (err) {
      setStatus("idle");
      setError(err instanceof Error ? err.message : "No pudimos guardar.");
    }
  };

  return (
    <section aria-labelledby="mis-competencias">
      <h2 id="mis-competencias" className="mb-3 text-lg font-semibold">Mis competencias</h2>
      {items === null && error === null && <div aria-busy="true" className="h-16 animate-pulse rounded bg-gray-800" />}
      {items !== null && (
        <ul className="mb-3 flex flex-wrap gap-2">
          {items.length === 0 && <li className="text-sm text-gray-400">Todavía no cargaste ninguna.</li>}
          {items.map(({ competency }) => (
            <li key={competency.id} className="flex items-center gap-1 rounded-full bg-emerald-500/20 px-3 py-1 text-sm text-emerald-400">
              {competency.name}
              <button type="button" aria-label={`Quitar ${competency.name}`} onClick={() => remove(competency.id)} className="px-1 text-emerald-400 hover:text-red-400">×</button>
            </li>
          ))}
        </ul>
      )}
      <label className="block text-sm font-medium text-gray-300">
        Agregar del catálogo
        <input
          role="combobox"
          aria-expanded={results !== null}
          aria-controls={listId}
          aria-autocomplete="list"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Ej.: TypeScript, inglés, trabajo en equipo"
          className="mt-1 block w-full rounded-md border border-gray-600 px-3 py-2 text-sm bg-gray-900 text-white placeholder-gray-500"
        />
      </label>
      {searching && <p className="mt-1 text-xs text-gray-500">Buscando…</p>}
      {!searching && results !== null && (
        <ul id={listId} role="listbox" className="mt-1 max-h-56 overflow-auto rounded-md border border-gray-700 bg-gray-900">
          {results.length === 0 && <li className="px-3 py-2 text-sm text-gray-400">No está en el catálogo.</li>}
          {results.map((r) => (
            <li key={r.id} role="option" aria-selected={false} onClick={() => add(r)} className="cursor-pointer px-3 py-2 text-sm hover:bg-gray-800">
              {r.name} <span className="text-xs text-gray-500">· {TYPE_LABEL[r.type]}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex items-center gap-3">
        <button type="button" onClick={() => void save()} disabled={!dirty || status === "saving"} className="rounded-md bg-emerald-500 px-4 py-2 text-sm text-white disabled:opacity-50">
          {status === "saving" ? "Guardando…" : "Guardar cambios"}
        </button>
        {dirty && status !== "saving" && <span className="text-xs text-amber-400">Cambios sin guardar</span>}
        {status === "saved" && <span role="status" className="text-xs text-emerald-400">Guardado ✓</span>}
      </div>
      {error !== null && (
        <p role="alert" className="mt-3 text-sm text-red-400">
          {error} <button type="button" onClick={() => void load()} className="underline">Reintentar</button>
        </p>
      )}
    </section>
  );
}

function Step({ step }: { step: PlanStep }) {
  return (
    <li className="text-sm">
      <span className="font-medium">{planPhrase(step.competency)}</span>
      <span className="text-gray-600">
        {" "}· desbloquea {step.unlocksJobs} {step.unlocksJobs === 1 ? "oferta" : "ofertas"}
        {step.avgSalaryUsd !== null && ` · ${usd.format(step.avgSalaryUsd)}/mes promedio`}
      </span>
      {(step.cost === "paid" || step.cost === "unknown") && <span className="block text-xs text-amber-800">Esta especialización puede tener costo</span>}
    </li>
  );
}

function ProgressPanel({ progress, error, onRetry }: { progress: Progress | null; error: string | null; onRetry: () => void }) {
  if (error !== null) {
    return (
      <p role="alert" className="text-sm text-red-700">
        {error} <button type="button" onClick={onRetry} className="underline">Reintentar</button>
      </p>
    );
  }
  if (progress === null) return <div aria-busy="true" aria-label="Calculando tu avance" className="h-48 animate-pulse rounded bg-gray-200" />;
  return (
    <section aria-labelledby="avance" className="space-y-4">
      <h2 id="avance" className="text-lg font-semibold">Tu avance hacia el Perfil comodín</h2>
      {progress.insufficientData && (
        <p className="rounded bg-amber-50 p-3 text-sm text-amber-900">Todavía hay pocos datos clasificados ({progress.sampleSize} ofertas).</p>
      )}
      {progress.total === 0 && !progress.insufficientData && (
        <p className="text-sm text-gray-600">Ninguna competencia aparece todavía en más de la mitad de las ofertas clasificadas: el Perfil comodín se completa a medida que la IA clasifica más ofertas.</p>
      )}
      <div hidden={progress.total === 0}>
        <div role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={progress.percent} aria-label="Avance" className="h-3 overflow-hidden rounded-full bg-gray-200">
          <div className="h-full bg-emerald-600 transition-all" style={{ width: `${progress.percent}%` }} />
        </div>
        <p className="mt-1 text-sm text-gray-700">{progress.percent}% ({progress.have.length} de {progress.total})</p>
      </div>
      {progress.plan.length > 0 && (
        <div>
          <h3 className="mb-2 font-medium">Plan: qué aprender primero</h3>
          <ol className="list-decimal space-y-1 pl-5">{progress.plan.map((s) => <Step key={s.competency.id} step={s} />)}</ol>
        </div>
      )}
      {progress.nextToLearn.length > 0 && (
        <div>
          <h3 className="mb-2 font-medium">Qué aprender después</h3>
          <ul className="list-disc space-y-1 pl-5">{progress.nextToLearn.map((s) => <Step key={s.competency.id} step={s} />)}</ul>
        </div>
      )}
    </section>
  );
}
