import type { Metadata } from "next";
import { AuthForm } from "@/components/AuthForm";

export const metadata: Metadata = { title: "Ingresar", robots: { index: false } };

export default function AccountPage() {
  return (
    <section className="mx-auto max-w-sm">
      <h1 className="mb-6 text-2xl font-semibold">Tu cuenta</h1>
      <AuthForm />
    </section>
  );
}
