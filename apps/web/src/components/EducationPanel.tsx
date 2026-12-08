"use client";

import { useState } from "react";
import type { EducationReport } from "@radar/shared";

type Kind = "all" | "grado" | "tecnica" | "curso";
const KINDS: { value: Kind; label: string }[] = [
  { value: "all", label: "Todos" },
  { value: "grado", label: "Grado" },
  { value: "tecnica", label: "Tecnicatura" },
  { value: "curso", label: "Máster / curso" },
];
const pct = (n: number) => `${Math.round(n * 100)}%`;

/** Formación que piden las ofertas, combinaciones ganadoras (con filtro) y claves del éxito. */
export function EducationPanel({ report }: { report: EducationReport }) {
  const [kind, setKind] = useState<Kind>("all");
  if (report.insufficientData) return null;
  const combos = report.combos.filter((c) => kind === "all" || c.type === kind);
  const tree = report.tree.filter((b) => kind === "all" || b.type === kind);

  return (
    <section aria-labelledby="formacion-titulo" className="space-y-4 rounded-md border border-gray-200 p-4">
      <h2 id="formacion-titulo" className="text-lg font-semibold">Formación y combinaciones ganadoras</h2>
      <div role="group" aria-label="Filtrar por tipo de formación" className="flex flex-wrap gap-2">
        {KINDS.map((k) => (
          <button
            key={k.value}
            type="button"
            aria-pressed={kind === k.value}
            onClick={() => setKind(k.value)}
            className={`rounded-full border px-3 py-1 text-sm ${kind === k.value ? "border-emerald-700 bg-emerald-700 text-white" : "border-gray-300 text-gray-700"}`}
          >
            {k.label}
          </button>
        ))}
      </div>

      <div>
        <h3 className="text-sm font-medium text-gray-900">Lo que mencionan las ofertas (dato, detección aproximada por texto)</h3>
        <ul className="mt-1 space-y-2 text-sm text-gray-700">
          {tree.map((b) => (
            <li key={b.id}>
              <strong>{b.label}: {pct(b.share)}</strong> ({b.jobs} de {report.sampleSize} ofertas)
              <ul className="ml-4 list-disc">
                {b.children.map((c) => (
                  <li key={c.id}>{c.label}: {pct(c.share)} ({c.jobs})</li>
                ))}
              </ul>
            </li>
          ))}
        </ul>
        <p className="mt-1 text-xs text-gray-600">
          {pct(report.noMention.share)} de las ofertas no menciona ninguna formación: en la práctica la mayoría pide
          experiencia y pruebas técnicas antes que un título.
        </p>
      </div>

      <div>
        <h3 className="text-sm font-medium text-gray-900">Combinaciones ganadoras</h3>
        {combos.length === 0 ? (
          <p className="mt-1 text-sm text-gray-700">No hay combinaciones para este filtro.</p>
        ) : (
          <ul className="mt-2 space-y-2">
            {combos.map((c) => (
              <li key={c.id} className="rounded border border-gray-200 p-2 text-sm">
                <details>
                  <summary className="cursor-pointer font-medium text-emerald-800">{c.title}</summary>
                  <p className="mt-1 text-gray-700"><strong>Dato:</strong> {c.evidence}</p>
                  <p className="mt-1 text-gray-700"><strong>Interpretación (no es un dato medido):</strong> {c.rationale}</p>
                </details>
              </li>
            ))}
          </ul>
        )}
      </div>

      <div>
        <h3 className="text-sm font-medium text-gray-900">Claves del éxito para quien recién entra</h3>
        <p className="mt-1 text-sm text-gray-700">
          <strong>Dato:</strong> bases que se piden como indispensables tanto en ofertas junior como senior:{" "}
          {report.keys.sharedBases.map((i) => `${i.competency.name} (${pct(i.share)})`).join(", ") || "sin datos suficientes"}.
        </p>
        <ul className="mt-1 list-disc space-y-1 pl-5 text-sm text-gray-700">
          {report.keys.interpretation.map((t) => (
            <li key={t}><strong>Interpretación:</strong> {t}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}
