import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import type { Me, RolesReport } from "@radar/shared";
import { ErrorMessage } from "@/components/ErrorMessage";
import { ItSectorSessionNotice, MissingSectorSessionNotice } from "@/components/SectorSessionNotice";
import { ShareBar } from "@/components/ShareBar";
import { SkeletonList } from "@/components/SkeletonList";
import { getSectorRoles, getSessionUser } from "@/lib/api";

export const metadata: Metadata = {
  title: "Roles de Administración",
  description: "Qué conocimientos definen cada rol administrativo y qué certificaciones ayudan a entrar.",
  robots: { index: false },
};

/** Roles privados del sector Administración. */
export default function AdministrationRolesPage() {
  return (
    <div className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Roles de Administración</h1>
        <p className="mt-2 max-w-2xl text-gray-700">
          Cada oferta de Administración se clasifica en un rol. Para cada uno se muestra qué conocimientos lo definen y qué certificaciones ayudan a entrar.
        </p>
      </header>

      <Suspense fallback={<SkeletonList rows={3} label="Cargando roles de Administración…" />}>
        <SectorRoles />
      </Suspense>
    </div>
  );
}

function costLabel(cost: "free" | "paid" | "unknown", costUsd: number | null): string {
  if (cost === "free") return "gratis";
  return costUsd === null ? "costo a confirmar" : "~US$" + costUsd;
}

async function SectorRoles() {
  const cookieHeader = (await cookies()).toString();
  if (cookieHeader === "") return <MissingSectorSessionNotice />;

  let user: Me | null;
  try {
    user = await getSessionUser(cookieHeader);
  } catch (error) {
    return <ErrorMessage error={error} />;
  }
  if (user === null) return <MissingSectorSessionNotice />;
  if (user.sector === "it") return <ItSectorSessionNotice />;

  let report: RolesReport;
  try {
    report = await getSectorRoles(cookieHeader);
  } catch (error) {
    return <ErrorMessage error={error} />;
  }
  return (
    <div className="grid gap-6 md:grid-cols-2">
      {report.roles.map((role) => (
        <section key={role.slug} aria-labelledby={"rol-admin-" + role.slug} className="rounded-md border border-gray-200 p-4">
          <h2 id={"rol-admin-" + role.slug} className="text-lg font-semibold">{role.name}</h2>
          <p className="text-xs text-gray-600">
            {role.sampleSize} ofertas vigentes de los últimos {report.days} días · Fuente: Get on Board, Himalayas, Remotive, HN
          </p>
          {role.insufficientData ? (
            <p className="mt-3 text-sm text-gray-700">Sin ofertas vigentes de este rol por ahora.</p>
          ) : (
            <div className="mt-3 space-y-3">
              <div>
                <h3 className="text-sm font-medium">Qué lo define</h3>
                <ul className="mt-1 space-y-2">
                  {role.technologies.slice(0, 6).map((technology) => (
                    <li key={technology.competency.id}>
                      <ShareBar label={technology.competency.name} share={technology.share} count={technology.jobs} total={role.sampleSize} />
                    </li>
                  ))}
                </ul>
                {role.skills.length > 0 && (
                  <p className="mt-2 text-sm text-gray-700">
                    <strong>Habilidades:</strong> {role.skills.map((skill) => skill.competency.name + " (" + skill.jobs + " ofertas)").join(", ")}.
                  </p>
                )}
              </div>
              <div>
                <h3 className="text-sm font-medium">Certificaciones para entrar (deducidas)</h3>
                {role.certifications.length === 0 ? (
                  <p className="text-sm text-gray-700">Sin certificaciones del catálogo para este rol.</p>
                ) : (
                  <ul className="mt-1 list-disc pl-5 text-sm text-gray-800">
                    {role.certifications.map((certification) => (
                      <li key={certification.name}>
                        <a href={certification.url} className="text-emerald-800 underline" target="_blank" rel="noreferrer">{certification.name}</a>{" "}
                        <span className="text-gray-600">({costLabel(certification.cost, certification.costUsd)}; cubre {certification.covers.map((covered) => covered.technology).join(", ")})</span>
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
