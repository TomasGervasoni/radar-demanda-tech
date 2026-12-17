"use client";

import { RoleFitReportSchema, roleReadiness, roleReadinessText } from "@radar/shared";
import type { CompetencyType, RoleFitReport, ShareItem, WildcardProfile } from "@radar/shared";
import { useEffect, useState } from "react";
import { apiFetch } from "@/lib/client";
import { Card } from "./Card";
import { SectionHeader } from "./SectionHeader";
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
    <Card aria-labelledby={"top-" + type} className="space-y-4">
      <SectionHeader id={"top-" + type} title={TITLES[type]} description={hint} />
      {loggedIn && (
        <p role="status" className="rounded-control border border-success/20 bg-success/10 p-3 text-sm text-success">
          Ya tenés {shown.length - missing.length} de {shown.length}.{" "}
          {missing.length === 0 ? "Cubrís todas." : <>Te faltan: <strong>{missing.slice(0, 6).map((i) => i.competency.name).join(", ")}</strong>.</>}
        </p>
      )}
      <ul className="grid gap-2 md:grid-cols-2">
        {shown.map((item) => {
          const have = owned.has(item.competency.id);
          return (
            <li key={item.competency.id} className={`rounded-control p-3 transition-colors ${loggedIn && !have ? "border border-warning/30 bg-warning/5" : "border border-transparent hover:bg-elevated/70"}`}>
              <ShareBar
                label={item.competency.name + (have ? " ✓ ya la tenés" : "")}
                share={item.share}
                count={item.jobs}
                total={profile.sampleSize}
                detail={item.requiredJobs === undefined ? undefined : item.requiredJobs + " como indispensable"}
              />
            </li>
          );
        })}
      </ul>
      {type === "soft_skill" && (
        <p className="border-t border-line pt-3 text-xs text-muted">
          Recomendado: <a href="https://youtube.com/playlist?list=PLeZM_KlLd432-fJNRG2mZamaMLBdlK4uM" target="_blank" rel="noopener noreferrer" className="text-accent underline decoration-accent/40 underline-offset-2">curso gratis de habilidades blandas</a>{" "}
          (Franco Pisso, YouTube · recomendación del autor)
        </p>
      )}
    </Card>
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
    <Card aria-labelledby="top20" className="space-y-5 border-line-strong/70">
      <SectionHeader
        id="top20"
        eyebrow="Demanda del mercado"
        title="Lo más pedido: top 20 de tecnologías y conceptos"
        description={`Porcentaje de las ${profile.sampleSize} ofertas de IT que lo piden (100% = todas las ofertas del filtro). Se muestran tecnologías y conceptos de ingeniería agrupados por tema. Los conceptos se detectan también en el texto de la oferta.`}
      />
      {loggedIn && (
        <p role="status" className="rounded-control border border-success/20 bg-success/10 p-3 text-sm text-success">
          Ya tenés {items.length - missing.length} de {items.length}.{" "}
          {missing.length === 0 ? "Cubrís todas." : <>Te faltan: <strong>{missing.slice(0, 6).map((item) => item.competency.name).join(", ")}</strong>.</>}
        </p>
      )}
      <ol className="grid gap-2 md:grid-cols-2">
        {items.map((item, index) => {
          const coveringName = item.coveredBy.find((name) => ownedNames.has(name.toLowerCase()));
          const have = coveringName !== undefined;
          return (
            <li key={item.group + item.competency.name} className={`rounded-control p-3 transition-colors ${loggedIn && !have ? "border border-warning/30 bg-warning/5" : "border border-line/60 bg-elevated/35 hover:bg-elevated/70"}`}>
              <ShareBar label={(index + 1) + ". " + item.competency.name + (have ? " ✓ ya la tenés" : "")} share={item.share} count={item.jobs} total={profile.sampleSize} detail={item.group === "concept" ? "concepto" + (have ? " · cuenta por: " + coveringName : "") : undefined} />
            </li>
          );
        })}
      </ol>
    </Card>
  );
}

/** Roles más frecuentes del filtro y encaje personal cuando hay sesión. */
export function TopRoles({ profile }: { profile: WildcardProfile }) {
  const [report, setReport] = useState<RoleFitReport | null>(null);
  const [loaded, setLoaded] = useState(false);
  useEffect(() => {
    apiFetch("/api/me/role-fit", RoleFitReportSchema)
      .then(setReport)
      .catch(() => setReport(null))
      .finally(() => setLoaded(true));
  }, []);
  const items = profile.topRoles;
  if (items.length === 0) return null;
  const readiness = new Map((report?.fits ?? []).map((fit) => [fit.slug, fit]));
  const ready = items.flatMap((item) => {
    const fit = readiness.get(item.slug);
    return fit !== undefined && roleReadiness(fit) === "ready" ? [item.name] : [];
  });
  return (
    <Card aria-labelledby="top-roles" className="space-y-5">
      <SectionHeader
        id="top-roles"
        title="Top 10 de roles"
        description={`Porcentaje de las ${profile.sampleSize} ofertas de IT que corresponde a cada rol (cada oferta cuenta en un solo rol).`}
      />
      {loaded && report?.hasCompetencies === true && (
        <p role="status" className="rounded-control border border-success/20 bg-success/10 p-3 text-sm text-success">Encajás en {ready.length} de 10 roles{ready.length > 0 ? ": " + ready.join(", ") : ""}.</p>
      )}
      <ol className="grid gap-2 md:grid-cols-2">
        {items.map((item, index) => {
          const fit = readiness.get(item.slug);
          return (
            <li key={item.slug} className="rounded-control border border-transparent p-3 transition-colors hover:bg-elevated/70">
              <ShareBar label={(index + 1) + ". " + item.name} share={item.share} count={item.jobs} total={profile.sampleSize} />
              {loaded && report?.hasCompetencies === true && fit !== undefined && (
                <>
                  <p className={"mt-2 text-sm font-semibold " + (roleReadiness(fit) === "ready" ? "text-success" : "text-secondary")}>{roleReadinessText(fit)}</p>
                  <p className="mt-1 text-xs leading-5 text-secondary"><strong>Te falta:</strong> {fit.missing.length === 0 ? "nada" : fit.missing.slice(0, 3).join(", ")}</p>
                </>
              )}
            </li>
          );
        })}
      </ol>
    </Card>
  );
}
