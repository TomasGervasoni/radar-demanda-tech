import type { PlanStep, Progress, WildcardProfile } from "@radar/shared";

const NEXT_TO_LEARN = 5;

/**
 * RN-20 / RN-21: compara el Perfil comodín con lo que el usuario ya tiene.
 * El plan ordena lo que falta por ofertas que desbloquea; ante empate, primero lo gratuito
 * (RN de certificaciones). "Qué aprender después" son las 5 que más ofertas desbloquean
 * fuera del Perfil comodín.
 */
export function buildProgress(wildcard: WildcardProfile, userCompetencyIds: ReadonlySet<number>, unlocks: PlanStep[]): Progress {
  // Sin Perfil comodín (nada llega al 50%), el avance se mide contra las más pedidas para que no quede en 0% sin sentido.
  const base = wildcard.items.length > 0 ? wildcard.items : wildcard.topItems;
  const wildcardRefs = base.map((i) => i.competency);
  const have = wildcardRefs.filter((c) => userCompetencyIds.has(c.id));
  const missing = wildcardRefs.filter((c) => !userCompetencyIds.has(c.id));
  const byId = new Map(unlocks.map((s) => [s.competency.id, s]));
  const costRank = (s: PlanStep) => (s.cost === "free" ? 0 : s.cost === null ? 1 : 2);

  const plan = missing
    .map((c): PlanStep => byId.get(c.id) ?? { competency: c, unlocksJobs: 0, avgSalaryUsd: null, cost: null })
    .sort((a, b) => b.unlocksJobs - a.unlocksJobs || costRank(a) - costRank(b) || a.competency.name.localeCompare(b.competency.name));
  const wildcardIds = new Set(wildcardRefs.map((c) => c.id));
  const nextToLearn = unlocks
    .filter((s) => !wildcardIds.has(s.competency.id) && !userCompetencyIds.has(s.competency.id) && s.unlocksJobs > 0)
    .slice(0, NEXT_TO_LEARN);

  const total = wildcardRefs.length;
  return {
    sampleSize: wildcard.sampleSize,
    insufficientData: wildcard.insufficientData,
    total,
    have,
    missing,
    percent: total === 0 ? 0 : Math.round((have.length * 100) / total),
    plan,
    nextToLearn,
  };
}
