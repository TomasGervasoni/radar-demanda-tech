"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { MeSchema, type Me } from "@radar/shared";
import { apiFetch, OkSchema } from "@/lib/client";

/** Parte de la navegación que depende de la sesión: se resuelve en el navegador. */
export function UserNav() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<Me | null | undefined>(undefined);
  const [pending, startTransition] = useTransition();

  // Se vuelve a consultar al cambiar de página: así refleja el login o el logout recién hechos.
  useEffect(() => {
    apiFetch("/api/me", MeSchema)
      .then(setUser)
      .catch(() => setUser(null));
  }, [pathname]);

  if (user === undefined) return <span aria-hidden className="ml-auto h-4 w-24 animate-pulse rounded bg-gray-200" />;
  if (user === null)
    return (
      <Link href="/cuenta" className="ml-auto rounded bg-emerald-700 px-3 py-1 text-sm text-white hover:bg-emerald-800">
        Ingresar
      </Link>
    );

  const logout = () =>
    startTransition(async () => {
      await apiFetch("/api/auth/logout", OkSchema, { method: "POST" }).catch(() => undefined);
      setUser(null);
      router.push("/");
      router.refresh();
    });

  return (
    <>
      <Link href="/ofertas" className="text-sm text-gray-700 hover:text-gray-900">Mis ofertas</Link>
      <Link href="/perfil" className="text-sm text-gray-700 hover:text-gray-900">Mi perfil</Link>
      {user.role === "admin" && <><Link href="/admin" className="text-sm text-gray-700 hover:text-gray-900">Admin</Link><Link href="/admin/estado" className="text-sm text-gray-700 hover:text-gray-900">Estado</Link><Link href="/admin/datos" className="text-sm text-gray-700 hover:text-gray-900">Datos</Link></>}
      <span className="ml-auto truncate text-xs text-gray-600">{user.email}</span>
      <button type="button" onClick={logout} disabled={pending} className="text-sm text-gray-700 underline disabled:opacity-60">
        {pending ? "Saliendo…" : "Salir"}
      </button>
    </>
  );
}
