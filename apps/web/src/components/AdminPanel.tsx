"use client";

import { useEffect, useState } from "react";
import { MeSchema } from "@radar/shared";
import { apiFetch } from "@/lib/client";
import { AuditLog, ImportRuns } from "@/components/AdminTables";
import { PendingCompetencies } from "@/components/PendingCompetencies";
import { ReviewJobs } from "@/components/ReviewJobs";

const TABS = { competencies: "Competencias pendientes", jobs: "Clasificaciones", imports: "Importaciones", audit: "Auditoría" } as const;
type Tab = keyof typeof TABS;

/** El rol se verifica en la API en cada pedido; acá solo evitamos mostrar un panel que va a fallar. */
export function AdminPanel() {
  const [access, setAccess] = useState<"checking" | "ok" | "denied">("checking");
  const [tab, setTab] = useState<Tab>("competencies");

  useEffect(() => {
    apiFetch("/api/me", MeSchema)
      .then((me) => setAccess(me.role === "admin" ? "ok" : "denied"))
      .catch(() => setAccess("denied"));
  }, []);

  if (access === "checking") return <div aria-busy="true" className="h-40 animate-pulse rounded bg-gray-200" />;
  if (access === "denied") return <p role="alert" className="text-sm text-red-700">Esta sección es solo para administradores.</p>;

  return (
    <div>
      <div role="tablist" aria-label="Secciones" className="mb-6 flex flex-wrap gap-2 border-b border-gray-200 pb-2">
        {(Object.keys(TABS) as Tab[]).map((t) => (
          <button key={t} type="button" role="tab" aria-selected={tab === t} onClick={() => setTab(t)}
            className={`rounded px-3 py-1 text-sm ${tab === t ? "bg-emerald-700 text-white" : "text-gray-700 hover:bg-gray-100"}`}>
            {TABS[t]}
          </button>
        ))}
      </div>
      <div role="tabpanel">
        {tab === "competencies" && <PendingCompetencies />}
        {tab === "jobs" && <ReviewJobs />}
        {tab === "imports" && <ImportRuns />}
        {tab === "audit" && <AuditLog />}
      </div>
    </div>
  );
}
