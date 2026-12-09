import type { Metadata } from "next";
import { Suspense } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { DataStatusBanner } from "@/components/DataStatusBanner";
import { FilterForm } from "@/components/FilterForm";
import { OwnedProvider } from "@/components/Owned";
import { RankingList } from "@/components/RankingList";
import { SkeletonList } from "@/components/SkeletonList";
import { getDataStatus, getRanking } from "@/lib/api";
import { PROFILE_OPTIONS, parseFilters } from "@/lib/filters";

export const metadata: Metadata = {
  title: "Ranking de competencias",
  description: "Las competencias más pedidas en ofertas tech reales, con sueldo promedio en USD.",
};

/** Panel público: ranking por perfil, tipo, país y modalidad (CU-04, HU-04). */
export default function RankingPage(props: PageProps<"/ranking">) {
  return (
    <OwnedProvider>
    <div className="space-y-6">
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Ranking de competencias</h1>
        <p className="mt-2 max-w-2xl text-gray-700">
          Qué se menciona más en las ofertas (indispensable o deseable) y cuánto pagan en promedio las que lo piden.
        </p>
      </div>
      <Suspense fallback={<SkeletonList rows={1} label="Cargando estado de los datos…" />}>
        <Status />
      </Suspense>
      <Suspense fallback={null}>
        <Filters searchParams={props.searchParams} />
      </Suspense>
      <Suspense fallback={<SkeletonList rows={10} label="Armando el ranking…" />}>
        <RankingTable searchParams={props.searchParams} />
      </Suspense>
    </div>
    </OwnedProvider>
  );
}

async function Status() {
  try {
    return <DataStatusBanner status={await getDataStatus()} />;
  } catch {
    return null;
  }
}

async function Filters({ searchParams }: Pick<PageProps<"/ranking">, "searchParams">) {
  return <FilterForm profiles={PROFILE_OPTIONS} current={parseFilters(await searchParams)} showExtra />;
}

async function RankingTable({ searchParams }: Pick<PageProps<"/ranking">, "searchParams">) {
  const filter = parseFilters(await searchParams);
  try {
    const ranking = await getRanking(filter);
    if (ranking.insufficientData) {
      return (
        <p role="status" className="rounded-md border border-amber-200 bg-amber-50 p-4 text-amber-900">
          Datos insuficientes: hay {ranking.sampleSize} ofertas en este filtro. Probá con uno más amplio.
        </p>
      );
    }
    return <RankingList items={ranking.items} sampleSize={ranking.sampleSize} />;
  } catch (error) {
    return <ErrorMessage error={error} />;
  }
}
