"use client";

import { useCallback, useEffect, useState } from "react";
import { DataAuditSchema, type DataAudit } from "@radar/shared";
import { apiFetch } from "@/lib/client";

/** Barra horizontal proporcional a `max`, con el número absoluto al lado. */
function Bar({ label, value, max, color = "bg-emerald-600", note }: { label: string; value: number; max: number; color?: string; note?: string }) {
  const width = max > 0 ? Math.max(1, Math.round((value / max) * 100)) : 0;
  return (
    <li className="grid grid-cols-[9rem_1fr_auto] items-center gap-2 text-sm">
      <span className="truncate" title={label}>{label}</span>
      <span className="h-4 overflow-hidden rounded bg-gray-100">
        <span className={`block h-full ${color}`} style={{ width: `${value === 0 ? 0 : width}%` }} />
      </span>
      <span className="tabular-nums text-gray-800">{value}{note ? ` ${note}` : ""}</span>
    </li>
  );
}

const pct = (n: number, d: number) => (d > 0 ? `${Math.round((n / d) * 1000) / 10}%` : "—");

export function DataAuditPanel() {
  const [data, setData] = useState<DataAudit | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setData(await apiFetch("/api/admin/data-audit", DataAuditSchema));
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "No pudimos cargar los datos.");
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { void load(); }, [load]);

  if (data === null) {
    return error !== null ? (
      <div><p role="alert" className="text-red-700">{error}</p>
        <button type="button" onClick={() => void load()} className="mt-2 min-h-11 rounded bg-emerald-700 px-4 text-white">Reintentar</button></div>
    ) : <p role="status" className="text-gray-700">Calculando cantidades…</p>;
  }

  const f = data.funnel;
  const maxSource = Math.max(...data.bySource.map((s) => s.total), 1);
  const maxTop = Math.max(...data.top.map((t) => Math.max(t.mentioned, t.textMentions ?? 0)), 1);
  return (
    <div className="space-y-8">
      <p className="text-xs text-gray-600">
        Calculado {new Date(data.checkedAt).toLocaleString("es")}.{" "}
        <button type="button" onClick={() => void load()} disabled={loading} className="underline">{loading ? "Actualizando…" : "Actualizar"}</button>
      </p>

      <section aria-labelledby="d-formula" className="rounded-md border border-emerald-200 bg-emerald-50 p-4 text-sm">
        <h2 id="d-formula" className="text-lg font-semibold">La fórmula</h2>
        <p className="mt-1">
          <strong>% de una competencia = ofertas de IT que la incluyen ÷ {data.denominator} ofertas de IT clasificadas</strong> (últimos {data.days} días).
          &quot;Incluyen&quot; significa que aparece en cualquier parte, indispensable o deseable. Cada competencia se calcula por separado:
          los porcentajes <strong>no suman 100%</strong>.
        </p>
        <p className="mt-2">
          <strong>Ejemplo:</strong> de 6 ofertas, las 6 piden Python (6/6 = 100%), 4 piden Inglés (4/6 = 67%) y 3 piden TypeScript
          (3/6 = 50%). Cada oferta suma a todas las competencias que nombra; no hay un solo &quot;match&quot; por oferta.
        </p>
      </section>

      <section aria-labelledby="d-fuentes">
        <h2 id="d-fuentes" className="mb-2 text-lg font-semibold">Ofertas por fuente (total guardado)</h2>
        <ul className="space-y-1">
          {data.bySource.map((s) => (
            <Bar key={s.source} label={s.source} value={s.total} max={maxSource}
              note={`(${s.classified} clasif., ${s.pending} pend., ${s.closed} cerradas)`} />
          ))}
        </ul>
      </section>

      <section aria-labelledby="d-embudo">
        <h2 id="d-embudo" className="mb-2 text-lg font-semibold">Embudo: de todas las ofertas a las que entran al cálculo</h2>
        <ul className="space-y-1">
          <Bar label="Guardadas" value={f.total} max={f.total} color="bg-gray-500" />
          <Bar label="Cerradas" value={f.closed} max={f.total} color="bg-gray-400" />
          <Bar label="Sin clasificar aún" value={f.pending} max={f.total} color="bg-amber-500" />
          <Bar label="A revisar (IA falló)" value={f.needsReview} max={f.total} color="bg-amber-600" />
          <Bar label="Clasificadas" value={f.classified} max={f.total} />
          <Bar label="Descartadas por no ser IT" value={f.excludedNonIt} max={f.total} color="bg-red-500" />
          <Bar label="Entran al cálculo" value={f.inCalculation} max={f.total} color="bg-emerald-700" />
        </ul>
        <p className="mt-2 text-xs text-gray-600">
          Controles de calidad sobre todas las guardadas: descripción vacía o &lt; 50 caracteres: <strong>{f.emptyOrShort}</strong> ({pct(f.emptyOrShort, f.total)});
          mal escritas (símbolos HTML o título &gt; 200): <strong>{f.badlyWritten}</strong> ({pct(f.badlyWritten, f.total)});
          duplicadas (mismo título y empresa): <strong>{f.duplicates}</strong> ({pct(f.duplicates, f.total)}).
          Solo se calcula sobre las clasificadas; el resto espera su turno.
        </p>
      </section>

      <section aria-labelledby="d-top">
        <h2 id="d-top" className="mb-2 text-lg font-semibold">Competencias más incluidas (cantidades y %)</h2>
        <p className="mb-2 text-xs text-gray-600">Verde: ofertas que la incluyen según la IA. Azul: ofertas cuya descripción nombra la palabra (control independiente, solo tecnologías).</p>
        <ul className="space-y-2">
          {data.top.map((t) => (
            <li key={t.name}>
              <ul className="space-y-0.5">
                <Bar label={t.name} value={t.mentioned} max={maxTop} note={`= ${pct(t.mentioned, data.denominator)} (${t.required} indispensable)`} />
                {t.textMentions !== null && <Bar label="búsqueda de texto" value={t.textMentions} max={maxTop} color="bg-sky-500" note={`= ${pct(t.textMentions, data.denominator)}`} />}
              </ul>
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="d-ml">
        <h2 id="d-ml" className="mb-1 text-lg font-semibold">Modelo propio de Machine Learning</h2>
        {data.ml === null ? (
          <p className="text-sm text-gray-700">Todavía no hay modelo entrenado (o el clasificador está apagado). Se entrena con <code>npm run ml:export</code> y <code>npm run ml:train</code>.</p>
        ) : (
          <>
            <p className="mb-2 text-sm text-gray-700">
              Aprendió de {data.ml.dataset} ofertas ya clasificadas y se evaluó con ofertas que nunca vio (train/test). Se usa como segunda opinión de la IA.
              Entrenado el {new Date(data.ml.trainedAt).toLocaleDateString("es-AR")}.
            </p>
            <ul className="space-y-3">
              {data.ml.models.map((m) => (
                <li key={m.name} className="rounded border border-gray-200 p-3 text-sm">
                  <p className="font-medium">{m.name === "is_it" ? "¿Es una oferta de IT?" : "¿Qué rol es?"}</p>
                  <p className="text-gray-700">
                    Acierta {Math.round(m.accuracy * 100)}% (adivinando siempre lo más común: {Math.round(m.baselineAccuracy * 100)}%) · F1 promedio {m.macroF1} · {m.train} para aprender, {m.test} para evaluar
                  </p>
                  <table className="mt-2 text-xs">
                    <thead><tr className="text-left text-gray-600"><th className="pr-4">Clase</th><th className="pr-4">Precision</th><th className="pr-4">Recall</th><th className="pr-4">F1</th><th>Ofertas</th></tr></thead>
                    <tbody>
                      {Object.entries(m.classes).map(([name, c]) => (
                        <tr key={name}><td className="pr-4">{name}</td><td className="pr-4">{c.precision}</td><td className="pr-4">{c.recall}</td><td className="pr-4">{c["f1-score"]}</td><td>{c.support}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>


      {data.sample !== null && (
        <section aria-labelledby="d-json">
          <h2 id="d-json" className="mb-2 text-lg font-semibold">Una oferta real: cruda y clasificada</h2>
          <h3 className="text-sm font-medium">Como llega de la fuente (guardada)</h3>
          <pre className="mt-1 max-h-72 overflow-auto rounded bg-gray-50 p-2 text-xs">{JSON.stringify(data.sample.raw, null, 2)}</pre>
          <h3 className="mt-3 text-sm font-medium">Después de clasificar con la IA</h3>
          <pre className="mt-1 max-h-72 overflow-auto rounded bg-gray-50 p-2 text-xs">{JSON.stringify(data.sample.classified, null, 2)}</pre>
        </section>
      )}
    </div>
  );
}
