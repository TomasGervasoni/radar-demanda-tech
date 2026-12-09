import type { Metadata } from "next";
import { Suspense } from "react";
import { ErrorMessage } from "@/components/ErrorMessage";
import { DataStatusBanner } from "@/components/DataStatusBanner";
import { FilterForm } from "@/components/FilterForm";
import { ShareBar } from "@/components/ShareBar";
import { SkeletonList } from "@/components/SkeletonList";
import { getDataStatus, getRanking } from "@/lib/api";
import { PROFILE_OPTIONS, parseFilters } from "@/lib/filters";

export const metadata: Metadata = {
  title: "Ranking de competencias",
  description: "Las competencias más pedidas en ofertas tech reales, con sueldo promedio en USD.",
};

const usd = new Intl.NumberFormat("es-AR", { style: "currency", currency: "USD", maximumFractionDigits: 0 });

/** Panel público: ranking por perfil, tipo, país y modalidad (CU-04, HU-04). */
export default function RankingPage(props: PageProps<"/ranking">) {
  return (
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
    return (
      <ol className="space-y-4 rounded-lg border border-gray-200 bg-white p-4">
        {ranking.items.map((item, index) => (
          <li key={item.competency.id} className="flex gap-3">
            <span className="w-6 text-right text-sm tabular-nums text-gray-500">{index + 1}</span>
            <div className="flex-1">
              <ShareBar
                label={item.competency.name}
                share={item.share}
                count={item.jobs}
                total={ranking.sampleSize}
                detail={`${
                  item.avgSalaryUsd === null
                    ? "sin datos de sueldo"
                    : `${usd.format(item.avgSalaryUsd)}/mes promedio (${item.salarySample} con sueldo)`
                }`}
              />
            </div>
          </li>
        ))}
      </ol>
    );
  } catch (error) {
    return <ErrorMessage error={error} />;
  }
}
