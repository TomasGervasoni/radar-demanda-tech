import type { Metadata } from "next";
import { AdminGate } from "@/components/AdminGate";
import { DataAuditPanel } from "@/components/DataAuditPanel";

export const metadata: Metadata = { title: "Datos y cálculos", robots: { index: false } };

export default function DataAuditPage() {
  return (
    <section>
      <h1 className="mb-2 text-2xl font-semibold">Datos y cálculos</h1>
      <p className="mb-6 max-w-2xl text-sm text-gray-700">
        Qué ofertas hay, cuántas pasan cada filtro y en base a qué se calcula cada porcentaje. Todo en cantidades absolutas.
      </p>
      <AdminGate><DataAuditPanel /></AdminGate>
    </section>
  );
}
