import { cacheLife } from "next/cache";
import { DataStatusSchema, EducationReportSchema, RolesReportSchema, RankingSchema, WildcardProfileSchema } from "@radar/shared";
import type { DataStatus, EducationReport, RolesReport, Ranking, StatsFilter, WildcardProfile } from "@radar/shared";

/**
 * Acceso a la API desde el servidor de Next. Cada respuesta se valida con el esquema
 * compartido y se guarda en caché 12 horas ("use cache"): los datos cambian una vez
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

/**
 * La API gratis de Render se duerme tras 15 minutos sin visitas y, al despertar (~1 min), responde con una página
 * HTML o un error 5xx. Por eso se reintenta unas veces con espera antes de rendirse.
 */
const RETRY_WAITS_MS = [2000, 5000, 10000, 15000];

async function getJson(path: string): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    const wait = RETRY_WAITS_MS[attempt];
    try {
      const response = await fetch(`${API_URL}${path}`);
      if (response.ok && (response.headers.get("content-type") ?? "").includes("json")) return await response.json();
      if (response.status < 500 && !response.ok) throw new ApiError(`La API respondió con un error (${response.status}).`);
    } catch (error) {
      if (error instanceof ApiError) throw error;
    }
    if (wait === undefined) throw new ApiError("La API está despertando (el servidor gratuito se duerme sin visitas). Recargá la página en un minuto.");
    await new Promise((resolve) => setTimeout(resolve, wait));
  }
}

export async function getWildcardProfile(filter: Partial<StatsFilter>): Promise<WildcardProfile> {
  "use cache";
  cacheLife("half-day");
  return WildcardProfileSchema.parse(await getJson(`/stats/wildcard-profile?${toQuery(filter)}`));
}

export async function getRanking(filter: Partial<StatsFilter>, limit = 15): Promise<Ranking> {
  "use cache";
  cacheLife("half-day");
  return RankingSchema.parse(await getJson(`/stats/ranking?${toQuery({ ...filter, limit })}`));
}

export async function getDataStatus(): Promise<DataStatus> {
  "use cache";
  cacheLife("half-day");
  return DataStatusSchema.parse(await getJson("/stats/status"));
}

export async function getEducation(filter: Partial<StatsFilter>): Promise<EducationReport> {
  "use cache";
  cacheLife("half-day");
  return EducationReportSchema.parse(await getJson(`/stats/education?${toQuery(filter)}`));
}

export async function getRoles(): Promise<RolesReport> {
  "use cache";
  cacheLife("half-day");
  return RolesReportSchema.parse(await getJson("/stats/roles"));
}
