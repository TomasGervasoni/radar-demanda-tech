"use client";

import { useEffect, useState, type ReactNode } from "react";
import { MeSchema } from "@radar/shared";
import { apiFetch } from "@/lib/client";

/** Evita mostrar una página de administración si la sesión no tiene rol admin. */
export function AdminGate({ children }: { children: ReactNode }) {
  const [access, setAccess] = useState<"checking" | "ok" | "denied">("checking");

  useEffect(() => {
    apiFetch("/api/me", MeSchema)
      .then((me) => setAccess(me.role === "admin" ? "ok" : "denied"))
      .catch(() => setAccess("denied"));
  }, []);

  if (access === "checking") return <div aria-busy="true" className="h-40 animate-pulse rounded bg-gray-200" />;
  if (access === "denied") return <p role="alert" className="text-sm text-red-700">Esta sección es solo para administradores.</p>;
  return <>{children}</>;
}
