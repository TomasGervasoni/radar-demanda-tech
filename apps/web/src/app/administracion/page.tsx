import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import type { Me, WildcardProfile } from "@radar/shared";
import { DataStatusBanner } from "@/components/DataStatusBanner";
import { ErrorMessage } from "@/components/ErrorMessage";
import { OwnedProvider } from "@/components/Owned";
import { ItSectorSessionNotice, MissingSectorSessionNotice } from "@/components/SectorSessionNotice";
import { ShareBar } from "@/components/ShareBar";
import { SkeletonList } from "@/components/SkeletonList";
import { TypeSection } from "@/components/WildcardTop";
import { getSectorDataStatus, getSectorWildcardProfile, getSessionUser } from "@/lib/api";

export const metadata: Metadata = {
  title: "Panel de Administración",
  description: "Perfil comodín, estado de los datos y accesos del sector Administración.",
  robots: { index: false },
};

/** Dashboard privado del sector Administración. */
export default function AdministrationPage() {
  return (
    <OwnedProvider>
      <div className="space-y-6">
        <header>
          <p className="text-xs font-medium uppercase tracking-[0.18em] text-accent">Sector Administración</p>
          <h1 className="mt-2 text-3xl font-bold tracking-tight">Panel de Administración</h1>
          <p className="mt-2 max-w-2xl text-gray-700">
            El Perfil comodín de las ofertas administrativas y los accesos para explorar el mercado del sector.
          </p>
        </header>

        <Suspense fallback={<SkeletonList rows={4} label="Cargando el panel de Administración…" />}>
          <SectorDashboard />
        </Suspense>
      </div>
    </OwnedProvider>
  );
}

async function SectorDashboard() {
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

  return <DashboardContent cookieHeader={cookieHeader} />;
}

async function DashboardContent({ cookieHeader }: { cookieHeader: string }) {
  const [profileResult, statusResult] = await Promise.allSettled([
    getSectorWildcardProfile({}, cookieHeader),
    getSectorDataStatus(cookieHeader),
  ]);

  return (
    <div className="space-y-8">
      <nav aria-label="Secciones de Administración" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <DashboardLink href="/administracion/ranking" title="Ranking" description="Competencias más pedidas" />
        <DashboardLink href="/administracion/roles" title="Roles" description="Conocimientos y certificaciones" />
        <DashboardLink href="/administracion/ofertas" title="Mis ofertas" description="Ofertas compatibles con tu perfil" />
        <DashboardLink href="/administracion/perfil" title="Mi perfil" description="Competencias y plan de aprendizaje" />
      </nav>

      <section aria-labelledby="perfil-administracion" className="space-y-5">
        <div>
          <h2 id="perfil-administracion" className="text-2xl font-semibold">Perfil comodín de Administración</h2>
          <p className="mt-1 text-sm text-gray-600">Lo mínimo que pide el mercado administrativo y las competencias más demandadas.</p>
        </div>
        {profileResult.status === "rejected" ? (
          <ErrorMessage error={profileResult.reason} />
        ) : (
          <WildcardSummary profile={profileResult.value} />
        )}
      </section>

      <section aria-labelledby="estado-administracion" className="space-y-3">
        <h2 id="estado-administracion" className="text-xl font-semibold">Estado de los datos</h2>
        {statusResult.status === "rejected" ? (
          <ErrorMessage error={statusResult.reason} />
        ) : (
          <DataStatusBanner status={statusResult.value} />
        )}
      </section>
    </div>
  );
}

function DashboardLink({ href, title, description }: { href: string; title: string; description: string }) {
  return (
    <Link href={href} className="rounded-card border border-line bg-surface p-4 shadow-card transition-colors hover:border-line-strong hover:bg-elevated">
      <span className="block font-medium">{title}</span>
      <span className="mt-1 block text-sm text-secondary">{description}</span>
    </Link>
  );
}

function WildcardSummary({ profile }: { profile: WildcardProfile }) {
  if (profile.insufficientData) {
    return (
      <p role="status" className="rounded-card border border-warning/30 bg-warning/10 p-4 text-warning">
        Todavía hay pocos datos del sector Administración: hay {profile.sampleSize} ofertas clasificadas. Probá con un filtro más amplio.
      </p>
    );
  }

  const items = profile.items.length > 0 ? profile.items : profile.topItems;
  return (
    <div className="space-y-6">
      <p className="text-sm text-secondary">
        Basado en {profile.sampleSize} ofertas de los últimos {profile.days} días.
      </p>

      {items.length > 0 && (
        <section aria-labelledby="nucleo-administracion">
          <h3 id="nucleo-administracion" className="mb-3 font-medium">
            {profile.items.length > 0 ? "Núcleo del perfil" : "Lo más pedido por ahora"}
          </h3>
          <ul className="grid gap-4 md:grid-cols-2">
            {items.map((item) => (
              <li key={item.competency.id} className="rounded-control border border-line bg-surface p-3">
                <ShareBar
                  label={item.competency.name}
                  share={item.share}
                  count={item.jobs}
                  total={profile.sampleSize}
                  detail={item.requiredJobs === undefined ? undefined : `${item.requiredJobs} como indispensable`}
                />
              </li>
            ))}
          </ul>
        </section>
      )}

      {profile.topRoles.length > 0 && (
        <section aria-labelledby="roles-populares-administracion">
          <h3 id="roles-populares-administracion" className="mb-3 font-medium">Roles más frecuentes</h3>
          <ul className="grid gap-3 md:grid-cols-2">
            {profile.topRoles.map((role) => (
              <li key={role.slug} className="rounded-control border border-line bg-surface p-3">
                <ShareBar label={role.name} share={role.share} count={role.jobs} total={profile.sampleSize} />
              </li>
            ))}
          </ul>
        </section>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <TypeSection profile={profile} type="technology" />
        <TypeSection profile={profile} type="soft_skill" />
        <TypeSection profile={profile} type="certification" />
        <TypeSection profile={profile} type="evidence" />
      </div>
    </div>
  );
}
