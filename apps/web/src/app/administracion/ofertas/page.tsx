import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import type { Me } from "@radar/shared";
import { ErrorMessage } from "@/components/ErrorMessage";
import { Feed } from "@/components/Feed";
import { ItSectorSessionNotice, MissingSectorSessionNotice } from "@/components/SectorSessionNotice";
import { SkeletonList } from "@/components/SkeletonList";
import { getSessionUser } from "@/lib/api";

export const metadata: Metadata = {
  title: "Mis ofertas de Administración",
  description: "Ofertas del sector Administración compatibles con las competencias cargadas en tu perfil.",
  robots: { index: false },
};

/** Feed privado del sector Administración. */
export default function AdministrationOffersPage() {
  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Mis ofertas de Administración</h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-600">
          Solo se listan las ofertas donde cumplís todo lo indispensable. Mirá en tu plan qué aprender para desbloquear más.
        </p>
      </header>

      <Suspense fallback={<SkeletonList rows={4} label="Cargando tus ofertas de Administración…" />}>
        <SectorOffers />
      </Suspense>
    </section>
  );
}

async function SectorOffers() {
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

  return <Feed profileHref="/administracion/perfil" />;
}
