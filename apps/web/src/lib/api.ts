import { cacheLife } from "next/cache";
import {
  DataStatusSchema,
  EducationReportSchema,
  MeSchema,
  RolesReportSchema,
  RankingSchema,
  WildcardProfileSchema,
} from "@radar/shared";
import type { DataStatus, EducationReport, Me, RolesReport, Ranking, StatsFilter, WildcardProfile } from "@radar/shared";

/**
 * Acceso a la API desde el servidor de Next. Cada respuesta se valida con el esquema
 * compartido. Las funciones públicas se guardan en caché 12 horas ("use cache");
 * las funciones de sector reenvían la cookie y se consultan en cada pedido.
 */
const API_URL = process.env["API_URL"] ?? "http://localhost:3000";

export class ApiError extends Error {
  readonly status: number | undefined;

  constructor(message: string, status?: number) {
    super(message);
    this.status = status;
  }
}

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

async function getJson(path: string, headers?: Record<string, string>): Promise<unknown> {
  for (let attempt = 0; ; attempt++) {
    const wait = RETRY_WAITS_MS[attempt];
    try {
      const response = await fetch(`${API_URL}${path}`, headers === undefined ? undefined : { headers });
      if (response.ok && (response.headers.get("content-type") ?? "").includes("json")) return await response.json();
      if (response.status < 500 && !response.ok) {
        throw new ApiError(`La API respondió con un error (${response.status}).`, response.status);
      }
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

/**
 * Sesión actual para las páginas del sector. La cookie se reenvía a la API y la
 * respuesta no se cachea en el servidor porque depende de la cuenta que hizo el pedido.
 */
export async function getSessionUser(cookieHeader: string): Promise<Me | null> {
  try {
    return MeSchema.parse(await getJson("/me", { cookie: cookieHeader }));
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) return null;
    throw error;
  }
}

export async function getSectorWildcardProfile(
  filter: Partial<StatsFilter>,
  cookieHeader: string,
): Promise<WildcardProfile> {
  return WildcardProfileSchema.parse(
    await getJson(`/stats/wildcard-profile?${toQuery(filter)}`, { cookie: cookieHeader }),
  );
}

export async function getSectorRanking(
  filter: Partial<StatsFilter>,
  cookieHeader: string,
  limit = 15,
): Promise<Ranking> {
  return RankingSchema.parse(
    await getJson(`/stats/ranking?${toQuery({ ...filter, limit })}`, { cookie: cookieHeader }),
  );
}

export async function getSectorRoles(cookieHeader: string): Promise<RolesReport> {
  return RolesReportSchema.parse(await getJson("/stats/roles", { cookie: cookieHeader }));
}

export async function getSectorDataStatus(cookieHeader: string): Promise<DataStatus> {
  return DataStatusSchema.parse(await getJson("/stats/status", { cookie: cookieHeader }));
}
