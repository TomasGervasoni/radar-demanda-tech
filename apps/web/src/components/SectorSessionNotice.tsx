import Link from "next/link";

/** Aviso para una visita sin sesión válida al panel de Administración. */
export function MissingSectorSessionNotice() {
  return (
    <section className="rounded-card border border-line bg-surface p-6 shadow-card">
      <h2 className="text-lg font-semibold">Ingresá para ver Administración</h2>
      <p className="mt-2 text-sm text-secondary">
        Este panel muestra los datos del sector Administración para tu cuenta. Iniciá sesión o creá una cuenta de Administración para continuar.
      </p>
      <Link href="/cuenta" className="mt-4 inline-flex min-h-11 items-center rounded-control bg-accent px-4 py-2 text-sm font-medium text-on-accent hover:bg-accent-hover">
        Ir a tu cuenta
      </Link>
    </section>
  );
}

/** La cuenta existe, pero pertenece al sector IT y no a Administración. */
export function ItSectorSessionNotice() {
  return (
    <section className="rounded-card border border-warning/30 bg-warning/10 p-6">
      <h2 className="text-lg font-semibold text-warning">Tu cuenta pertenece al sector IT</h2>
      <p className="mt-2 text-sm text-secondary">
        Este panel corresponde a Administración. Podés seguir usando el <Link href="/ranking" className="font-medium text-accent underline">panel público de IT</Link>.
      </p>
    </section>
  );
}
