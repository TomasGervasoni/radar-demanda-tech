"use client";

import { useEffect, useState } from "react";
import { ROLE_READINESS_TEXT, RoleFitReportSchema, roleReadiness } from "@radar/shared";
import type { RoleFitReport } from "@radar/shared";
import { apiFetch } from "@/lib/client";
import { ShareBar } from "./ShareBar";

/** "Recomendado para vos": en qué roles encajan mejor las competencias cargadas. */
export function RoleFitPanel({ refreshKey }: { refreshKey: number }) {
  const [report, setReport] = useState<RoleFitReport | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setError(null);
    apiFetch("/api/me/role-fit", RoleFitReportSchema)
      .then(setReport)
      .catch((err: unknown) => setError(err instanceof Error ? err.message : "No pudimos calcular los roles recomendados."));
  }, [refreshKey]);

  return (
    <section aria-labelledby="recomendado" className="md:col-span-2">
      <h2 id="recomendado" className="text-lg font-semibold">Recomendado para vos</h2>
      {error !== null ? (
        <p role="alert" className="text-sm text-red-700">{error}</p>
      ) : report === null ? (
        <div aria-busy="true" className="mt-2 h-24 animate-pulse rounded bg-gray-200" />
      ) : !report.hasCompetencies ? (
        <p className="text-sm text-gray-700">Cargá tus competencias (o importá tu CV) para ver en qué roles encajás mejor.</p>
      ) : (
        <>
          <p className="text-sm text-gray-700">
            Mejores encajes: <strong>{report.fits.slice(0, 3).map((f) => f.name).join(", ")}</strong>. El porcentaje es cuánto de lo
            que más piden las ofertas de ese rol ya tenés.
          </p>
          <ul className="mt-3 grid gap-4 md:grid-cols-2">
            {report.fits.slice(0, 4).map((f) => (
              <li key={f.slug} className="rounded-md border border-gray-200 p-3">
                <ShareBar label={f.name} share={f.coverage} />
                <p className={"mt-1 text-sm font-semibold " + (roleReadiness(f.coverage) === "ready" ? "text-green-800" : "text-gray-800")}>
                  {ROLE_READINESS_TEXT[roleReadiness(f.coverage)]}
                </p>
                <p className="mt-1 text-xs text-gray-700"><strong>Te falta:</strong> {f.missing.length === 0 ? "nada" : f.missing.slice(0, 5).join(", ")}</p>
                {f.certifications.length > 0 && (
                  <p className="text-xs text-gray-700">
                    <strong>Certificaciones:</strong> {f.certifications.map((c) => c.name + (c.cost === "free" ? " (gratis)" : "")).join(" · ")}
                  </p>
                )}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
