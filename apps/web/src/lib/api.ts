import { cacheLife } from "next/cache";
import { DataStatusSchema, EducationReportSchema, RolesReportSchema, RankingSchema, WildcardProfileSchema } from "@radar/shared";
import type { DataStatus, EducationReport, RolesReport, Ranking, StatsFilter, WildcardProfile } from "@radar/shared";

/**
 * Acceso a la API desde el servidor de Next. Cada respuesta se valida con el esquema
 * compartido y se guarda en caché unos minutos ("use cache"): los datos cambian una vez
 * por día, no hace falta pedirlos en cada visita.
 */
const API_URL = process.env["API_URL"] ?? "http://localhost:3000";

export class ApiError extends Error {}

function toQuery(filter: Partial<StatsFilter> & Record<string, string | number | undefined>): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filter)) {
    if (value !== undefined && value !== "") params.set(key, String(value));
  }
  return params.toString();
}

async function getJson(path: string): Promise<unknown> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`);
  } catch {
    throw new ApiError("No pudimos conectarnos con la API. ¿Está corriendo?");
  }
  if (!response.ok) throw new ApiError(`La API respondió con un error (${response.status}).`);
  return response.json();
}

export async function getWildcardProfile(filter: Partial<StatsFilter>): Promise<WildcardProfile> {
  "use cache";
  cacheLife("minutes");
  return WildcardProfileSchema.parse(await getJson(`/stats/wildcard-profile?${toQuery(filter)}`));
}

export async function getRanking(filter: Partial<StatsFilter>, limit = 15): Promise<Ranking> {
  "use cache";
  cacheLife("minutes");
  return RankingSchema.parse(await getJson(`/stats/ranking?${toQuery({ ...filter, limit })}`));
}

export async function getDataStatus(): Promise<DataStatus> {
  "use cache";
  cacheLife("minutes");
  return DataStatusSchema.parse(await getJson("/stats/status"));
}

export async function getEducation(filter: Partial<StatsFilter>): Promise<EducationReport> {
  "use cache";
  cacheLife("minutes");
  return EducationReportSchema.parse(await getJson(`/stats/education?${toQuery(filter)}`));
}

export async function getRoles(): Promise<RolesReport> {
  "use cache";
  cacheLife("minutes");
  return RolesReportSchema.parse(await getJson("/stats/roles"));
}
