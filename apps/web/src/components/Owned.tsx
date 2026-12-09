"use client";

import { createContext, useContext, useEffect, useState, type ReactNode } from "react";
import { z } from "zod";
import { UserCompetencySchema } from "@radar/shared";
import { apiFetch } from "@/lib/client";

/** Ids de las competencias que la persona ya cargó. Vacío si no hay sesión (la página sigue siendo pública). */
const OwnedContext = createContext<ReadonlySet<number>>(new Set());
const OwnedNamesContext = createContext<ReadonlySet<string>>(new Set());

export function OwnedProvider({ children }: { children: ReactNode }) {
  const [owned, setOwned] = useState<ReadonlySet<number>>(new Set());
  const [ownedNames, setOwnedNames] = useState<ReadonlySet<string>>(new Set());
  useEffect(() => {
    apiFetch("/api/me/competencies", z.array(UserCompetencySchema))
      .then((items) => {
        setOwned(new Set(items.map((i) => i.competency.id)));
        setOwnedNames(new Set(items.map((i) => i.competency.name.toLowerCase())));
      })
      .catch(() => {
        setOwned(new Set());
        setOwnedNames(new Set());
      }); // sin sesión: no se marca nada
  }, []);
  return <OwnedContext.Provider value={owned}><OwnedNamesContext.Provider value={ownedNames}>{children}</OwnedNamesContext.Provider></OwnedContext.Provider>;
}

export const useOwned = () => useContext(OwnedContext);
export const useOwnedNames = () => useContext(OwnedNamesContext);
