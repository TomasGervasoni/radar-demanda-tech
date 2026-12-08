import type { Metadata } from "next";
import { AskJobs } from "@/components/AskJobs";

export const metadata: Metadata = { title: "Preguntale a las ofertas", robots: { index: false } };

export default function AskPage() {
  return (
    <section>
      <h1 className="text-2xl font-semibold">Preguntale a las ofertas</h1>
      <p className="mb-8 mt-1 text-sm text-gray-600">
        Escribí una pregunta y busco en las ofertas guardadas. La respuesta cita las ofertas en las que se basa; verificá siempre en el enlace original.
      </p>
      <AskJobs />
    </section>
  );
}
