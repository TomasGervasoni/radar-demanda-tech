import { Suspense } from "react";
import { THRESHOLDS, type WildcardProfile } from "@radar/shared";
import { Card } from "@/components/Card";
import { SectionHeader } from "@/components/SectionHeader";
import { OwnedProvider } from "@/components/Owned";
import { TopRequirements, TopRoles, TypeSection } from "@/components/WildcardTop";
import { specializeHint } from "@/lib/hints";
import { DataStatusBanner } from "@/components/DataStatusBanner";
import { EducationPanel } from "@/components/EducationPanel";
import { Expectations } from "@/components/Expectations";
import { FilterForm } from "@/components/FilterForm";
import { SkeletonList } from "@/components/SkeletonList";
import { ErrorMessage } from "@/components/ErrorMessage";
import { getDataStatus, getEducation, getWildcardProfile } from "@/lib/api";
import { PROFILE_LABELS, PROFILE_OPTIONS, parseFilters } from "@/lib/filters";

/** Portada: el Perfil comodín (CU-12, HU-11 sin cuenta). */
export default function HomePage(props: PageProps<"/">) {
  return (
    <OwnedProvider>
      <div className="space-y-8">
        <header className="border-b border-line pb-7">
          <p className="mb-3 text-xs font-medium uppercase tracking-[0.18em] text-accent">Analítica del mercado IT</p>
          <h1 className="max-w-3xl text-3xl font-semibold tracking-[-0.035em] text-foreground sm:text-4xl">El Perfil comodín</h1>
          <p className="mt-3 max-w-2xl text-sm leading-6 text-secondary sm:text-base">
            Lo mínimo que pide más de la mitad de las ofertas de los últimos {THRESHOLDS.wildcardDays} días: tecnologías,
            habilidades blandas, certificaciones y evidencia. Es lo primero que conviene tener.
          </p>
        </header>

        <Suspense fallback={<SkeletonList rows={1} label="Cargando estado de los datos…" />}>
          <StatusSection />
        </Suspense>

        <Suspense fallback={null}>
          <Filters searchParams={props.searchParams} />
        </Suspense>

        <Suspense fallback={<SkeletonList label="Calculando el Perfil comodín…" />}>
          <WildcardSection searchParams={props.searchParams} part="top" />
        </Suspense>

        <Suspense fallback={<SkeletonList rows={2} label="Calculando formación y combinaciones…" />}>
          <EducationSection searchParams={props.searchParams} />
        </Suspense>

        <Suspense fallback={<SkeletonList rows={2} label="Calculando lo que se espera…" />}>
          <WildcardSection searchParams={props.searchParams} part="rest" />
        </Suspense>
      </div>
    </OwnedProvider>
  );
}

async function StatusSection() {
  try {
    return <DataStatusBanner status={await getDataStatus()} />;
  } catch {
    return null; // el error principal lo muestra la sección del perfil
  }
}

function TopNotice({ profile }: { profile: WildcardProfile }) {
  if (profile.topItems.length === 0) return null;
  return (
    <p role="status" className="rounded-control border border-warning/30 bg-warning/10 p-4 text-sm text-warning">
      Ninguna competencia llega al {profile.threshold * 100}% de las {profile.sampleSize} ofertas: mostramos las más pedidas de cada tipo.
    </p>
  );
}

async function Filters({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const filter = parseFilters(await searchParams);
  return (
    <Card aria-labelledby="filters-title" className="space-y-5">
      <SectionHeader id="filters-title" title="Ajustar el panorama" description="Filtrá las ofertas reales para explorar un perfil, nivel o país." />
      <FilterForm profiles={PROFILE_OPTIONS} current={filter} />
    </Card>
  );
}

async function WildcardSection({ searchParams, part }: Pick<PageProps<"/">, "searchParams"> & { part: "top" | "rest" }) {
  const filter = parseFilters(await searchParams);
  try {
    const profile = await getWildcardProfile(filter);
    const scope = [filter.profile ? PROFILE_LABELS[filter.profile] : "Todos los perfiles", filter.country ?? "todos los países"].join(" · ");
    if (profile.insufficientData) {
      return (
        <p role="status" className="rounded-card border border-warning/30 bg-warning/10 p-4 text-warning">
          Datos insuficientes para {scope}: hay {profile.sampleSize} ofertas clasificadas y hacen falta al menos{" "}
          {THRESHOLDS.minSample}. Probá con un filtro más amplio.
        </p>
      );
    }
    if (part === "rest") {
      return (
        <div className="space-y-6">
          <Expectations profile={profile} level={filter.seniority} />
          <TypeSection profile={profile} type="evidence" />
        </div>
      );
    }
    return (
      <section aria-labelledby="perfil-titulo" className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2 px-1">
          <h2 id="perfil-titulo" className="text-sm font-medium text-secondary">Resultados del filtro</h2>
          <p className="text-xs text-muted">{scope} · {profile.sampleSize} ofertas</p>
        </div>
        {profile.items.length === 0 && <TopNotice profile={profile} />}
        <TopRequirements profile={profile} />
        <TopRoles profile={profile} />
        <TypeSection profile={profile} type="technology" hint={specializeHint(profile)} />
        <TypeSection profile={profile} type="soft_skill" />
      </section>
    );
  } catch (error) {
    return <ErrorMessage error={error} />;
  }
}

async function EducationSection({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const filter = parseFilters(await searchParams);
  try {
    return <EducationPanel report={await getEducation(filter)} />;
  } catch {
    return null; // el error principal lo muestra la sección del perfil
  }
}
