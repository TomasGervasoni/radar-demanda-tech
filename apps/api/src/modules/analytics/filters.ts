import type { Sector, StatsFilter } from "@radar/shared";

/**
 * Arma el WHERE parametrizado para las vistas de analítica. Función pura: se testea sin base.
 * Los valores nunca se pegan al SQL: van en `params` ($1, $2...).
 */
export function buildFilters(filter: StatsFilter, sector: Sector, firstParam = 1): { where: string; params: unknown[] } {
  const clauses: string[] = [];
  const params: unknown[] = [];
  const next = (value: unknown): string => {
    params.push(value);
    return `$${firstParam + params.length - 1}`;
  };

  // El sector siempre lo decide la sesión validada en el servidor, nunca el cliente.
  clauses.push(`sector = ${next(sector)}`);
  clauses.push(`published_at >= now() - make_interval(days => ${next(filter.days)})`);
  if (filter.profile !== undefined) clauses.push(`profile = ${next(filter.profile)}`);
  if (filter.jobType !== undefined) clauses.push(`job_type = ${next(filter.jobType)}`);
  if (filter.workMode !== undefined) clauses.push(`work_mode = ${next(filter.workMode)}`);
  if (filter.seniority === "senior") clauses.push("seniority IN ('senior', 'expert')");
  else if (filter.seniority !== undefined) clauses.push(`seniority = ${next(filter.seniority)}`);
  if (filter.country !== undefined) {
    // Compara sin mayúsculas: "argentina" encuentra "Argentina".
    clauses.push(`EXISTS (SELECT 1 FROM unnest(countries) AS c WHERE lower(c) = lower(${next(filter.country)}))`);
  }
  return { where: clauses.join(" AND "), params };
}

/** RN-09: con menos de `minSample` ofertas no se informa un porcentaje. */
export function isInsufficient(sampleSize: number, minSample: number): boolean {
  return sampleSize < minSample;
}
