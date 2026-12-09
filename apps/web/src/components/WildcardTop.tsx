"use client";

import type { CompetencyType, ShareItem, WildcardProfile } from "@radar/shared";
import { useOwned, useOwnedNames } from "./Owned";
import { ShareBar } from "./ShareBar";

const TITLES: Record<CompetencyType, string> = {
  technology: "Tecnologías: en qué especializarte",
  soft_skill: "Habilidades",
  certification: "Certificaciones",
  evidence: "Evidencia",
};

/** Una sección del Perfil comodín con su propio top. Con sesión marca lo que ya tenés y resalta lo que falta. */
export function TypeSection({ profile, type, hint }: { profile: WildcardProfile; type: CompetencyType; hint?: string }) {
  const owned = useOwned();
  const items: ShareItem[] = profile.topByType[type];
  if (items.length === 0) return null;
  const shown = type === "technology" ? items.slice(0, 12) : items;
  const missing = shown.filter((i) => !owned.has(i.competency.id));
  const loggedIn = owned.size > 0;
  return (
    <section aria-labelledby={"top-" + type} className="space-y-3 rounded-md border border-gray-200 p-4">
      <h2 id={"top-" + type} className="text-lg font-semibold">{TITLES[type]}</h2>
      {hint !== undefined && <p className="text-sm text-gray-700">{hint}</p>}
      {loggedIn && (
        <p role="status" className="rounded bg-emerald-50 p-2 text-sm text-emerald-900">
          Ya tenés {shown.length - missing.length} de {shown.length}.{" "}
          {missing.length === 0 ? "Cubrís todas." : <>Te faltan: <strong>{missing.slice(0, 6).map((i) => i.competency.name).join(", ")}</strong>.</>}
        </p>
      )}
      <ul className="grid gap-3 md:grid-cols-2">
        {shown.map((item) => {
          const have = owned.has(item.competency.id);
          return (
            <li key={item.competency.id} className={loggedIn && !have ? "rounded border border-amber-300 bg-amber-50 p-2" : "p-2"}>
              <ShareBar
                label={item.competency.name + (have ? " ✓ ya la tenés" : "")}
                share={item.share}
                detail={item.jobs + " ofertas la incluyen" + (item.requiredJobs === undefined ? "" : " (" + item.requiredJobs + " como indispensable)")}
              />
            </li>
          );
        })}
      </ul>
      {type === "soft_skill" && (
        <p className="pt-1 text-xs text-gray-500">
          Recomendado: <a href="https://youtube.com/playlist?list=PLeZM_KlLd432-fJNRG2mZamaMLBdlK4uM" target="_blank" rel="noopener noreferrer" className="text-emerald-800 underline">curso gratis de habilidades blandas</a>{" "}
          (Franco Pisso, YouTube · recomendación del autor)
        </p>
      )}
    </section>
  );
}

/** Top conjunto de tecnologías y conceptos de ingeniería, con porcentaje sobre el filtro. */
export function TopRequirements({ profile }: { profile: WildcardProfile }) {
  const ownedNames = useOwnedNames();
  const items = profile.topRequirements;
  if (items.length === 0) return null;
  const missing = items.filter((item) => !item.coveredBy.some((name) => ownedNames.has(name.toLowerCase())));
  const loggedIn = ownedNames.size > 0;
  return (
    <section aria-labelledby="top20" className="space-y-3 rounded-md border border-gray-200 p-4">
      <h2 id="top20" className="text-lg font-semibold">Lo más pedido: top 20 de tecnologías y conceptos</h2>
      <p className="text-sm text-gray-700">Porcentaje de las {profile.sampleSize} ofertas de IT que lo piden (100% = todas las ofertas del filtro). Se muestran tecnologías y conceptos de ingeniería agrupados por tema. Los conceptos se detectan también en el texto de la oferta.</p>
      {loggedIn && (
        <p role="status" className="rounded bg-emerald-50 p-2 text-sm text-emerald-900">
          Ya tenés {items.length - missing.length} de {items.length}.{" "}
          {missing.length === 0 ? "Cubrís todas." : <>Te faltan: <strong>{missing.slice(0, 6).map((item) => item.competency.name).join(", ")}</strong>.</>}
        </p>
      )}
      <ol className="grid gap-3 md:grid-cols-2">
        {items.map((item, index) => {
          const coveringName = item.coveredBy.find((name) => ownedNames.has(name.toLowerCase()));
          const have = coveringName !== undefined;
          return <li key={item.group + item.competency.name} className={loggedIn && !have ? "rounded border border-amber-300 bg-amber-50 p-2" : "p-2"}>
            <ShareBar label={(index + 1) + ". " + item.competency.name + (have ? " ✓ ya la tenés" : "")} share={item.share} detail={item.jobs + " ofertas" + (item.group === "concept" ? " · concepto" + (have ? " · cuenta por: " + coveringName : "") : "")} />
          </li>;
        })}
      </ol>
    </section>
  );
}
