import type { Metadata } from "next";
import { Suspense } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { ShareBar } from "@/components/ShareBar";
import { SkeletonList } from "@/components/SkeletonList";
import { getRoles } from "@/lib/api";

export const metadata: Metadata = {
  title: "Roles y certificaciones",
  description: "Qué conocimientos definen cada rol tech y qué certificaciones sirven para entrar.",
};

/** Un rol es el tipo de puesto (DevOps, Datos, QA...). Cada oferta se clasifica en uno. */
export default function RolesPage() {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Roles y certificaciones</h1>
        <p className="mt-2 max-w-2xl text-gray-700">
          Cada oferta de IT se clasifica en un rol. Para cada uno se muestra qué conocimientos lo definen (los que más
          incluyen sus ofertas) y qué certificaciones ayudan a entrar. Así se ve cómo un grupo de conocimientos matchea con un puesto.
        </p>
      </div>
      <Suspense fallback={<SkeletonList rows={3} label="Cargando roles…" />}>
        <Roles />
      </Suspense>
    </div>
  );
}

function costLabel(cost: "free" | "paid" | "unknown", costUsd: number | null): string {
  if (cost === "free") return "gratis";
  return costUsd === null ? "costo a confirmar" : "~US$" + costUsd;
}

async function Roles() {
  let report;
  try {
    report = await getRoles();
  } catch (error) {
    return <ErrorMessage error={error} />;
  }
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {report.roles.map((role) => (
        <section key={role.slug} aria-labelledby={"rol-" + role.slug} className="rounded-md border border-gray-200 p-4">
          <h2 id={"rol-" + role.slug} className="text-lg font-semibold">{role.name}</h2>
          <p className="text-xs text-gray-600">
            {role.sampleSize} ofertas vigentes de los últimos {report.days} días · Fuente: Get on Board, Himalayas, Remotive, HN
          </p>
          {role.insufficientData ? (
            <p className="mt-3 text-sm text-gray-700">Datos insuficientes: hacen falta más ofertas de este rol para sacar conclusiones.</p>
          ) : (
            <div className="mt-3 space-y-3">
              <div>
                <h3 className="text-sm font-medium">Qué lo define</h3>
                <ul className="mt-1 space-y-2">
                  {role.technologies.slice(0, 6).map((t) => (
                    <li key={t.competency.id}>
                      <ShareBar label={t.competency.name} share={t.share} detail={t.jobs + " de " + role.sampleSize + " ofertas del rol"} />
                    </li>
                  ))}
                </ul>
                {role.skills.length > 0 && (
                  <p className="mt-2 text-sm text-gray-700">
                    <strong>Habilidades:</strong> {role.skills.map((s) => s.competency.name + " (" + Math.round(s.share * 100) + "%)").join(", ")}.
                  </p>
                )}
              </div>
              <div>
                <h3 className="text-sm font-medium">Certificaciones para entrar (deducidas)</h3>
                {role.certifications.length === 0 ? (
                  <p className="text-sm text-gray-700">Sin certificaciones del catálogo para este rol.</p>
                ) : (
                  <ul className="mt-1 list-disc pl-5 text-sm text-gray-800">
                    {role.certifications.map((c) => (
                      <li key={c.name}>
                        <a href={c.url} className="text-emerald-800 underline" target="_blank" rel="noreferrer">{c.name}</a>{" "}
                        <span className="text-gray-600">({costLabel(c.cost, c.costUsd)}; cubre {c.covers.map((x) => x.technology).join(", ")})</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </section>
      ))}
    </div>
  );
}
