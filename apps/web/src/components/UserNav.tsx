"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { MeSchema, type Me } from "@radar/shared";
import { apiFetch, OkSchema } from "@/lib/client";
import { Button } from "./Button";

interface NavItem {
  href: string;
  label: string;
}

const PUBLIC_ITEMS: NavItem[] = [
  { href: "/", label: "Perfil comodín" },
  { href: "/ranking", label: "Ranking" },
  { href: "/roles", label: "Roles" },
];

const PRIVATE_ITEMS: NavItem[] = [
  { href: "/ofertas", label: "Mis ofertas" },
  { href: "/perfil", label: "Mi perfil" },
];

const ADMIN_SECTOR_ITEMS: NavItem[] = [
  { href: "/administracion", label: "Panel Administración" },
  { href: "/administracion/ranking", label: "Ranking Administración" },
  { href: "/administracion/roles", label: "Roles Administración" },
  { href: "/administracion/ofertas", label: "Mis ofertas" },
  { href: "/administracion/perfil", label: "Mi perfil" },
];

const ADMIN_ITEMS: NavItem[] = [
  { href: "/admin", label: "Admin" },
  { href: "/admin/estado", label: "Estado" },
  { href: "/admin/datos", label: "Datos" },
];

function isActive(pathname: string, href: string): boolean {
  if (href === "/") return pathname === "/";
  if (href === "/administracion") return pathname === "/administracion";
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavLinks({ items, pathname, mobile = false }: { items: NavItem[]; pathname: string; mobile?: boolean }) {
  return items.map((item) => {
    const active = isActive(pathname, item.href);
    return (
      <Link
        key={item.href}
        href={item.href}
        aria-current={active ? "page" : undefined}
        className={`inline-flex min-h-11 items-center rounded-control px-3 py-2 text-sm transition-colors duration-150 ${
          active ? "bg-elevated text-foreground" : "text-secondary hover:bg-elevated hover:text-foreground"
        } ${mobile ? "block" : ""}`}
      >
        {item.label}
      </Link>
    );
  });
}

/** Navegación pública y privada; la sesión se vuelve a consultar al cambiar de página. */
export function UserNav() {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<Me | null | undefined>(undefined);
  const [pending, startTransition] = useTransition();
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    setMenuOpen(false);
    apiFetch("/api/me", MeSchema)
      .then(setUser)
      .catch(() => setUser(null));
  }, [pathname]);

  const logout = () =>
    startTransition(async () => {
      await apiFetch("/api/auth/logout", OkSchema, { method: "POST" }).catch(() => undefined);
      setUser(null);
      router.push("/");
      router.refresh();
    });

  const signedIn = user !== null && user !== undefined;

  return (
    <>
      <nav aria-label="Principal" className="ml-auto hidden items-center gap-1 md:flex">
        <NavLinks items={PUBLIC_ITEMS} pathname={pathname} />
        {signedIn && user.sector === "it" && <NavLinks items={PRIVATE_ITEMS} pathname={pathname} />}
        {signedIn && user.sector === "admin" && (
          <>
            <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
            <NavLinks items={ADMIN_SECTOR_ITEMS} pathname={pathname} />
          </>
        )}
        {signedIn && user.role === "admin" && (
          <>
            <span className="mx-1 h-5 w-px bg-line" aria-hidden="true" />
            <NavLinks items={ADMIN_ITEMS} pathname={pathname} />
          </>
        )}
        <span className="mx-2 h-5 w-px bg-line" aria-hidden="true" />
        {user === undefined ? (
          <span aria-hidden className="h-8 w-24 animate-pulse rounded-control bg-elevated" />
        ) : user === null ? (
          <Link href="/cuenta" className="inline-flex min-h-11 items-center rounded-control border border-accent bg-accent px-3.5 py-2 text-sm font-medium text-on-accent transition-colors hover:bg-accent-hover">
            Ingresar
          </Link>
        ) : (
          <>
            <span className="max-w-44 truncate px-2 text-xs text-muted" title={user.email}>{user.email}</span>
            <span className="rounded-full border border-line px-2 py-1 text-xs text-secondary">
              {user.sector === "it" ? "IT" : "Administración"}
            </span>
            <Button variant="ghost" onClick={logout} disabled={pending} className="min-h-9 px-2.5 py-1.5">
              {pending ? "Saliendo…" : "Salir"}
            </Button>
          </>
        )}
      </nav>

      <Button
        variant="secondary"
        className="ml-auto px-3 md:hidden"
        aria-expanded={menuOpen}
        aria-controls="mobile-navigation"
        aria-label={menuOpen ? "Cerrar menú de navegación" : "Abrir menú de navegación"}
        onClick={() => setMenuOpen((open) => !open)}
      >
        <svg aria-hidden="true" viewBox="0 0 20 20" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="1.5">
          {menuOpen
            ? <path d="m5 5 10 10M15 5 5 15" strokeLinecap="round" />
            : <path d="M3 5h14M3 10h14M3 15h14" strokeLinecap="round" />}
        </svg>
      </Button>

      {menuOpen && (
        <nav id="mobile-navigation" aria-label="Navegación móvil" className="mt-3 basis-full rounded-card border border-line bg-surface p-3 shadow-elevated md:hidden">
          <div className="space-y-1">
            <NavLinks items={PUBLIC_ITEMS} pathname={pathname} mobile />
            {signedIn && user.sector === "it" && <NavLinks items={PRIVATE_ITEMS} pathname={pathname} mobile />}
            {signedIn && user.sector === "admin" && (
              <>
                <span className="my-2 block h-px bg-line" aria-hidden="true" />
                <NavLinks items={ADMIN_SECTOR_ITEMS} pathname={pathname} mobile />
              </>
            )}
            {signedIn && user.role === "admin" && (
              <>
                <span className="my-2 block h-px bg-line" aria-hidden="true" />
                <NavLinks items={ADMIN_ITEMS} pathname={pathname} mobile />
              </>
            )}
          </div>
          <div className="mt-3 border-t border-line pt-3">
            {user === undefined ? (
              <span aria-hidden className="block h-10 animate-pulse rounded-control bg-elevated" />
            ) : user === null ? (
              <Link href="/cuenta" className="flex min-h-11 items-center justify-center rounded-control border border-accent bg-accent px-3.5 py-2 text-sm font-medium text-on-accent">
                Ingresar
              </Link>
            ) : (
              <div className="flex items-center justify-between gap-3 px-1">
                <div className="min-w-0">
                  <span className="block break-all text-xs text-muted">{user.email}</span>
                  <span className="mt-1 inline-block rounded-full border border-line px-2 py-0.5 text-xs text-secondary">
                    {user.sector === "it" ? "IT" : "Administración"}
                  </span>
                </div>
                <Button variant="ghost" onClick={logout} disabled={pending} className="shrink-0">
                  {pending ? "Saliendo…" : "Salir"}
                </Button>
              </div>
            )}
          </div>
        </nav>
      )}
    </>
  );
}
