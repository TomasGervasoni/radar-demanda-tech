import type { Metadata } from "next";
import { AdminPanel } from "@/components/AdminPanel";

export const metadata: Metadata = { title: "Administración", robots: { index: false } };

export default function AdminPage() {
  return (
    <section>
      <h1 className="mb-6 text-2xl font-semibold">Administración</h1>
      <AdminPanel />
    </section>
  );
}
