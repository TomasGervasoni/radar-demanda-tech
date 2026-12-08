import { Suspense } from "react";
import { THRESHOLDS, type WildcardProfile } from "@radar/shared";
import { OwnedProvider } from "@/components/Owned";
import { TypeSection, specializeHint } from "@/components/WildcardTop";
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
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">El Perfil comodín</h1>
        <p className="mt-2 max-w-2xl text-gray-700">
          Lo mínimo que pide más de la mitad de las ofertas de los últimos {THRESHOLDS.wildcardDays} días: tecnologías,
          habilidades blandas, certificaciones y evidencia. Es lo primero que conviene tener.
        </p>
        <details className="mt-2 max-w-2xl text-sm text-gray-600">
          <summary className="cursor-pointer text-emerald-800">¿Cómo se calcula?</summary>
          <p className="mt-1">
            Se toman las ofertas de IT ya clasificadas de los últimos {THRESHOLDS.wildcardDays} días (ese es el total). Para cada
            competencia se cuenta <strong>en cuántas de esas ofertas aparece</strong>, como indispensable o como deseable, y se divide por el total.
          </p>
          <p className="mt-1">
            Cada porcentaje es independiente de los demás, así que <strong>no suman 100%</strong>: una oferta puede pedir Python, AWS y SQL a la vez.
            Si de 100 ofertas de IT 26 incluyen Python, Python vale 26%. Entra al Perfil comodín toda competencia que aparece en más del{" "}
            {THRESHOLDS.wildcard * 100}% de las ofertas. Con menos de {THRESHOLDS.minSample} ofertas no mostramos porcentajes para no engañar.
            El detalle con cantidades está en <a className="underline" href="/admin/datos">Datos (admin)</a>.
          </p>
        </details>
      </div>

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
  const first = profile.topItems[0];
  if (first === undefined) return null;
  return (
    <p role="status" className="rounded-md border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
      Ninguna competencia llega al {profile.threshold * 100}% de las {profile.sampleSize} ofertas, así que todavía no hay
      un Perfil comodín. Mostramos las más pedidas de cada tipo: por ejemplo, {first.competency.name} aparece en{" "}
      {first.jobs} de {profile.sampleSize} ofertas ({Math.round(first.share * 100)}%). Con más ofertas clasificadas y
      un perfil elegido (arriba) los porcentajes se concentran.
    </p>
  );
}

async function Filters({ searchParams }: Pick<PageProps<"/">, "searchParams">) {
  const filter = parseFilters(await searchParams);
  return <FilterForm profiles={PROFILE_OPTIONS} current={filter} />;
}

async function WildcardSection({ searchParams, part }: Pick<PageProps<"/">, "searchParams"> & { part: "top" | "rest" }) {
  const filter = parseFilters(await searchParams);
  try {
    const profile = await getWildcardProfile(filter);
    const scope = [filter.profile ? PROFILE_LABELS[filter.profile] : "Todos los perfiles", filter.country ?? "todos los países"].join(" · ");
    if (profile.insufficientData) {
      return (
        <p role="status" className="rounded-md border border-amber-200 bg-amber-50 p-4 text-amber-900">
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
      <section aria-labelledby="perfil-titulo" className="space-y-4">
        <h2 id="perfil-titulo" className="text-sm text-gray-700">
          {scope} · {profile.sampleSize} ofertas
        </h2>
        {profile.items.length === 0 && <TopNotice profile={profile} />}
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
