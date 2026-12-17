import type { Metadata } from "next";
import { cookies } from "next/headers";
import { Suspense } from "react";
import type { Me } from "@radar/shared";
import { ErrorMessage } from "@/components/ErrorMessage";
import { MyProfile } from "@/components/MyProfile";
import { ItSectorSessionNotice, MissingSectorSessionNotice } from "@/components/SectorSessionNotice";
import { SkeletonList } from "@/components/SkeletonList";
import { getSessionUser } from "@/lib/api";

export const metadata: Metadata = {
  title: "Mi perfil de Administración",
  description: "Competencias, avance y plan de aprendizaje para las ofertas del sector Administración.",
  robots: { index: false },
};

/** Perfil privado del sector Administración. */
export default function AdministrationProfilePage() {
  return (
    <section className="space-y-6">
      <header>
        <h1 className="text-3xl font-bold tracking-tight">Mi perfil de Administración</h1>
        <p className="mt-2 max-w-2xl text-sm text-gray-600">
          Cargá tus competencias para ver tu avance y las ofertas del sector que podés desbloquear.
        </p>
      </header>

      <Suspense fallback={<SkeletonList rows={4} label="Cargando tu perfil de Administración…" />}>
        <SectorProfile />
      </Suspense>
    </section>
  );
}

async function SectorProfile() {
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

  return <MyProfile />;
}
