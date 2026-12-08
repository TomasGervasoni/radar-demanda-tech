import type { MarketRole, RoleFit } from "@radar/shared";

/**
 * Encaje de una persona con un rol: de lo que define al rol (sus tecnologías y habilidades más
 * incluidas), qué parte del "peso" ya tiene. El peso de cada conocimiento es el % de ofertas del rol
 * que lo incluyen, así que faltar Docker en DevOps pesa más que faltar algo poco pedido.
 */
export function scoreRoleFit(role: MarketRole, owned: ReadonlySet<string>): RoleFit {
  const defining = [...role.technologies.slice(0, 8), ...role.skills.slice(0, 2)];
  const total = defining.reduce((a, i) => a + i.share, 0);
  const have = defining.filter((i) => owned.has(i.competency.name));
  const missing = defining.filter((i) => !owned.has(i.competency.name));
  // Núcleo del rol (RN de núcleo mínimo): lo que es INDISPENSABLE en ≥ 50% de sus ofertas, que es lo que un filtro ATS
  // descarta si falta. Si nada llega, las 3 más pedidas. "Listo" exige tener el 100% de ese núcleo.
  const required = (i: (typeof defining)[number]) => (i.requiredJobs ?? i.jobs) / Math.max(role.sampleSize, 1);
  const core = defining.filter((i) => (i.requiredJobs === undefined ? i.share : required(i)) >= 0.5);
  const coreItems = core.length > 0 ? core : defining.slice(0, 3);
  const coreMet = coreItems.length > 0 && coreItems.every((i) => owned.has(i.competency.name));
  const got = have.reduce((a, i) => a + i.share, 0);
  return {
    slug: role.slug,
    name: role.name,
    coverage: total === 0 ? 0 : Math.round((got / total) * 1000) / 1000,
    have: have.map((i) => i.competency.name),
    missing: missing.map((i) => i.competency.name),
    coreMet,
    compatibleJobs: 0,
    certifications: role.certifications.filter((c) => !owned.has(c.name)),
  };
}

/** Los roles con datos suficientes, de mejor a peor encaje. */
export function rankRoleFits(roles: readonly MarketRole[], owned: ReadonlySet<string>): RoleFit[] {
  return roles
    .filter((r) => !r.insufficientData)
    .map((r) => scoreRoleFit(r, owned))
    .sort((a, b) => b.coverage - a.coverage);
}
