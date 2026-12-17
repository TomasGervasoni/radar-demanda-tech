import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import type { Me } from "@radar/shared";
import { DataStatusBanner } from "@/components/DataStatusBanner";
import { ErrorMessage } from "@/components/ErrorMessage";
import { FilterForm } from "@/components/FilterForm";
import { OwnedProvider } from "@/components/Owned";
import { RankingList } from "@/components/RankingList";
import { ItSectorSessionNotice, MissingSectorSessionNotice } from "@/components/SectorSessionNotice";
import { SkeletonList } from "@/components/SkeletonList";
import { getSectorDataStatus, getSectorRanking, getSessionUser } from "@/lib/api";
import { ADMIN_PROFILE_OPTIONS, parseFilters } from "@/lib/filters";

export const metadata: Metadata = {
  title: "Ranking de Administración",
  description: "Las competencias más pedidas en ofertas del sector Administración, con sueldos promedio en USD.",
  robots: { index: false },
};

/** Ranking privado con los perfiles del sector Administración. */
export default function AdministrationRankingPage(props: PageProps<"/administracion/ranking">) {
  return (
    <OwnedProvider>
      <div className="space-y-6">
        <header>
          <h1 className="text-3xl font-bold tracking-tight">Ranking de Administración</h1>
          <p className="mt-2 max-w-2xl text-gray-700">
            Qué se menciona más en las ofertas administrativas y cuánto pagan en promedio las que lo piden.
          </p>
        </header>

        <Suspense fallback={<SkeletonList rows={10} label="Cargando el ranking de Administración…" />}>
          <SectorRanking searchParams={props.searchParams} />
        </Suspense>
      </div>
    </OwnedProvider>
  );
}

async function SectorRanking({ searchParams }: Pick<PageProps<"/administracion/ranking">, "searchParams">) {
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

  const filter = parseFilters(await searchParams);
  return (
    <div className="space-y-6">
      <Suspense fallback={<SkeletonList rows={1} label="Cargando estado de los datos…" />}>
        <Status cookieHeader={cookieHeader} />
      </Suspense>
      <FilterForm profiles={ADMIN_PROFILE_OPTIONS} current={filter} showExtra />
      <RankingTable filter={filter} cookieHeader={cookieHeader} />
    </div>
  );
}

async function Status({ cookieHeader }: { cookieHeader: string }) {
  try {
    return <DataStatusBanner status={await getSectorDataStatus(cookieHeader)} />;
  } catch (error) {
    return <ErrorMessage error={error} />;
  }
}

async function RankingTable({ filter, cookieHeader }: { filter: ReturnType<typeof parseFilters>; cookieHeader: string }) {
  try {
    const ranking = await getSectorRanking(filter, cookieHeader);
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
