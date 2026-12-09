import type { Metadata } from "next";
import { Feed } from "@/components/Feed";

export const metadata: Metadata = { title: "Mis ofertas", robots: { index: false } };

export default function OffersPage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">Ofertas para vos</h1>
      <p className="mb-8 mt-1 text-sm text-gray-600">
        Solo se listan las ofertas donde cumplís todo lo indispensable: si falta algo, el filtro ATS suele descartar la postulación. Mirá en tu plan qué aprender para desbloquear más.
      </p>
      <Feed />
    </section>
  );
}
