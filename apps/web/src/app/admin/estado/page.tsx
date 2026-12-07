import type { Metadata } from "next";
import { AdminGate } from "@/components/AdminGate";
import { StatusPanel } from "@/components/StatusPanel";

export const metadata: Metadata = { title: "Estado del entorno", robots: { index: false } };

export default function StatusPage() {
  return (
    <section>
      <h1 className="mb-6 text-2xl font-semibold">Estado del entorno</h1>
      <AdminGate><StatusPanel /></AdminGate>
    </section>
  );
}
