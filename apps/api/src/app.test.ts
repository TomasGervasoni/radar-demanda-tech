import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { JobListItemSchema } from "@radar/shared";
import type { JobListItem, Sector, WildcardProfile } from "@radar/shared";
import { buildApp } from "./app.ts";
import { signAccessToken } from "./modules/identity/tokens.ts";

const sampleJob: JobListItem = {
  id: 1,
  title: "Backend Developer",
  company: "Acme",
  source: { slug: "getonboard", name: "Get on Board" },
  originalUrl: "https://www.getonbrd.com/jobs/backend-dev-acme",
  countries: ["Remote"],
  workMode: "remote",
  jobType: "employment",
  seniority: "junior",
  salaryMin: 2000,
  salaryMax: 2500,
  currency: "USD",
  salaryPeriod: "month",
  publishedAt: "2026-12-01T00:00:00.000Z",
};

function emptyWildcard(days: number): WildcardProfile {
  return {
    sampleSize: 40,
    insufficientData: false,
    days,
    threshold: 0.5,
    items: [],
    topItems: [],
    topRequirements: [],
    topRoles: [],
    topByType: { technology: [], soft_skill: [], certification: [], evidence: [] },
    expectations: { avgRequired: 0, avgNice: 0, core: [], nice: [], certifications: [] },
  };
}

function appWithJobs(jobs: JobListItem[]) {
  const calls: Array<{ params: { limit: number; offset: number }; sector: Sector }> = [];
  const analyticsSectors: Sector[] = [];
  const app = buildApp({
    listJobs: async (params, sector) => {
      calls.push({ params, sector });
      return { total: jobs.length, items: jobs };
    },
    wildcardProfile: async (filter, sector) => {
      analyticsSectors.push(sector);
      return emptyWildcard(filter.days);
    },
    ranking: async (filter) => ({ sampleSize: 10, insufficientData: true, days: filter.days, items: [] }),
    trend: async () => null,
    dataStatus: async () => ({ classifiedJobs: 0, pendingJobs: 0, sources: [] }),
  });
  return { app, calls, analyticsSectors };
}

function appWithCors(corsOrigins?: string[]) {
  return buildApp({
    listJobs: async () => ({ total: 0, items: [] }),
    wildcardProfile: async (filter) => emptyWildcard(filter.days),
    ranking: async (filter) => ({ sampleSize: 0, insufficientData: true, days: filter.days, items: [] }),
    trend: async () => null,
    dataStatus: async () => ({ classifiedJobs: 0, pendingJobs: 0, sources: [] }),
  }, corsOrigins === undefined ? {} : { corsOrigins });
}

async function accessToken(sector: Sector): Promise<string> {
  return signAccessToken({ userId: 1, role: "user", sector });
}

describe("API", () => {
  beforeAll(() => {
    vi.stubEnv("JWT_SECRET", `test-secret-${"x".repeat(40)}`);
  });

  afterAll(() => {
    vi.unstubAllEnvs();
  });

  it("permite únicamente los orígenes CORS configurados", async () => {
    const app = appWithCors(["http://localhost:8081"]);
    const allowed = await app.inject({ method: "GET", url: "/health", headers: { origin: "http://localhost:8081" } });
    const rejected = await app.inject({ method: "GET", url: "/health", headers: { origin: "http://evil.com" } });
    expect(allowed.headers["access-control-allow-origin"]).toBe("http://localhost:8081");
    expect(rejected.headers["access-control-allow-origin"]).toBeUndefined();
    await app.close();
  });

  it("no envía cabeceras CORS si no hay orígenes configurados", async () => {
    const app = appWithCors();
    const response = await app.inject({ method: "GET", url: "/health", headers: { origin: "http://localhost:8081" } });
    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
    await app.close();
  });

  it("GET /health responde ok", async () => {
    const { app } = appWithJobs([]);
    const response = await app.inject({ method: "GET", url: "/health" });
    expect(response.statusCode).toBe(200);
    expect(response.json()).toEqual({ status: "ok" });
    await app.close();
  });

  it("GET /jobs devuelve ofertas con fuente y enlace original (RN-18)", async () => {
    const { app, calls } = appWithJobs([sampleJob]);
    const response = await app.inject({ method: "GET", url: "/jobs" });
    expect(response.statusCode).toBe(200);
    const body = response.json<{ total: number; items: unknown[] }>();
    expect(body.total).toBe(1);
    expect(JobListItemSchema.safeParse(body.items[0]).success).toBe(true);
    expect(calls[0]).toEqual({ params: { limit: 20, offset: 0 }, sector: "it" });
    await app.close();
  });

  it("GET /jobs rechaza un limit fuera de rango con un mensaje claro", async () => {
    const { app } = appWithJobs([]);
    const response = await app.inject({ method: "GET", url: "/jobs?limit=500" });
    expect(response.statusCode).toBe(400);
    expect(response.json<{ error: string }>().error).toBe("Parámetros inválidos");
    await app.close();
  });

  it("GET /stats/wildcard-profile usa 90 días por defecto (RN-19)", async () => {
    const { app } = appWithJobs([]);
    const response = await app.inject({ method: "GET", url: "/stats/wildcard-profile?profile=backend" });
    expect(response.statusCode).toBe(200);
    expect(response.json<{ days: number }>().days).toBe(90);
    await app.close();
  });

  it("GET /stats/ranking rechaza un perfil que no existe", async () => {
    const { app } = appWithJobs([]);
    const response = await app.inject({ method: "GET", url: "/stats/ranking?profile=chef" });
    expect(response.statusCode).toBe(400);
    await app.close();
  });

  it("GET /stats/trend responde 404 si la competencia no existe", async () => {
    const { app } = appWithJobs([]);
    const response = await app.inject({ method: "GET", url: "/stats/trend/999" });
    expect(response.statusCode).toBe(404);
    await app.close();
  });

  it("usa el sector admin de una sesión validada", async () => {
    const { app, analyticsSectors } = appWithJobs([]);
    const token = await accessToken("admin");
    const response = await app.inject({
      method: "GET",
      url: "/stats/wildcard-profile",
      headers: { cookie: `access_token=${token}` },
    });
    expect(response.statusCode).toBe(200);
    expect(analyticsSectors).toEqual(["admin"]);
    await app.close();
  });

  it("usa IT para un pedido anónimo e ignora un sector enviado por el cliente", async () => {
    const { app, analyticsSectors } = appWithJobs([]);
    const response = await app.inject({ method: "GET", url: "/stats/wildcard-profile?sector=admin" });
    expect(response.statusCode).toBe(200);
    expect(analyticsSectors).toEqual(["it"]);
    expect(response.headers["cache-control"]).toBe("public, s-maxage=43200, stale-while-revalidate=86400");
    await app.close();
  });

  it("cachea ranking público para la misma query", async () => {
    let calls = 0;
    const { app } = appWithJobs([]);
    // Cada buildApp conserva un caché aislado para los datos públicos.
    const cachedApp = buildApp({
      listJobs: async () => ({ total: 0, items: [] }),
      wildcardProfile: async () => emptyWildcard(90),
      ranking: async () => { calls++; return { sampleSize: 10, insufficientData: true, days: 90, items: [] }; },
      trend: async () => null,
      dataStatus: async () => ({ classifiedJobs: 0, pendingJobs: 0, sources: [] }),
    });
    await cachedApp.inject({ method: "GET", url: "/stats/ranking?profile=backend" });
    await cachedApp.inject({ method: "GET", url: "/stats/ranking?profile=backend" });
    expect(calls).toBe(1);
    await app.close();
    await cachedApp.close();
  });

  it("no mezcla el caché de dos sesiones de sectores distintos", async () => {
    const sectors: Sector[] = [];
    const cachedApp = buildApp({
      listJobs: async () => ({ total: 0, items: [] }),
      wildcardProfile: async () => emptyWildcard(90),
      ranking: async (_filter, _limit, sector) => {
        sectors.push(sector);
        return { sampleSize: 10, insufficientData: true, days: 90, items: [] };
      },
      trend: async () => null,
      dataStatus: async () => ({ classifiedJobs: 0, pendingJobs: 0, sources: [] }),
    });
    const adminToken = await accessToken("admin");
    const itToken = await accessToken("it");
    const url = "/stats/ranking?profile=backend";
    await cachedApp.inject({ method: "GET", url, headers: { cookie: `access_token=${adminToken}` } });
    await cachedApp.inject({ method: "GET", url, headers: { cookie: `access_token=${itToken}` } });
    expect(sectors).toEqual(["admin", "it"]);
    await cachedApp.close();
  });

  it("marca como privados los datos de una respuesta con sesión", async () => {
    const { app } = appWithJobs([]);
    const token = await accessToken("admin");
    const response = await app.inject({
      method: "GET",
      url: "/stats/wildcard-profile",
      headers: { cookie: `access_token=${token}` },
    });
    expect(response.headers["cache-control"]).toBe("private, no-store");
    await app.close();
  });
});
