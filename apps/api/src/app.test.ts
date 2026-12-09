import { describe, expect, it } from "vitest";
import { JobListItemSchema } from "@radar/shared";
import type { JobListItem } from "@radar/shared";
import { buildApp } from "./app.ts";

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

function appWithJobs(jobs: JobListItem[]) {
  const calls: Array<{ limit: number; offset: number }> = [];
  const app = buildApp({
    listJobs: async (params) => {
      calls.push(params);
      return { total: jobs.length, items: jobs };
    },
    wildcardProfile: async (filter) => ({ sampleSize: 40, insufficientData: false, days: filter.days, threshold: 0.5, items: [], topItems: [], topRequirements: [], topRoles: [], topByType: { technology: [], soft_skill: [], certification: [], evidence: [] }, expectations: { avgRequired: 0, avgNice: 0, core: [], nice: [], certifications: [] } }),
    ranking: async (filter) => ({ sampleSize: 10, insufficientData: true, days: filter.days, items: [] }),
    trend: async () => null,
    dataStatus: async () => ({ classifiedJobs: 0, pendingJobs: 0, sources: [] }),
  });
  return { app, calls };
}

function appWithCors(corsOrigins?: string[]) {
  return buildApp({
    listJobs: async () => ({ total: 0, items: [] }),
    wildcardProfile: async (filter) => ({ sampleSize: 0, insufficientData: true, days: filter.days, threshold: 0.5, items: [], topItems: [], topRequirements: [], topRoles: [], topByType: { technology: [], soft_skill: [], certification: [], evidence: [] }, expectations: { avgRequired: 0, avgNice: 0, core: [], nice: [], certifications: [] } }),
    ranking: async (filter) => ({ sampleSize: 0, insufficientData: true, days: filter.days, items: [] }),
    trend: async () => null,
    dataStatus: async () => ({ classifiedJobs: 0, pendingJobs: 0, sources: [] }),
  }, corsOrigins === undefined ? {} : { corsOrigins });
}

describe("API", () => {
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
  });

  it("GET /jobs devuelve ofertas con fuente y enlace original (RN-18)", async () => {
    const { app, calls } = appWithJobs([sampleJob]);
    const response = await app.inject({ method: "GET", url: "/jobs" });
    expect(response.statusCode).toBe(200);
    const body = response.json<{ total: number; items: unknown[] }>();
    expect(body.total).toBe(1);
    expect(JobListItemSchema.safeParse(body.items[0]).success).toBe(true);
    expect(calls[0]).toEqual({ limit: 20, offset: 0 });
  });

  it("GET /jobs rechaza un limit fuera de rango con un mensaje claro", async () => {
    const { app } = appWithJobs([]);
    const response = await app.inject({ method: "GET", url: "/jobs?limit=500" });
    expect(response.statusCode).toBe(400);
    expect(response.json<{ error: string }>().error).toBe("Parámetros inválidos");
  });

  it("GET /stats/wildcard-profile usa 90 días por defecto (RN-19)", async () => {
    const { app } = appWithJobs([]);
    const response = await app.inject({ method: "GET", url: "/stats/wildcard-profile?profile=backend" });
    expect(response.statusCode).toBe(200);
    expect(response.json<{ days: number }>().days).toBe(90);
  });

  it("GET /stats/ranking rechaza un perfil que no existe", async () => {
    const { app } = appWithJobs([]);
    const response = await app.inject({ method: "GET", url: "/stats/ranking?profile=chef" });
    expect(response.statusCode).toBe(400);
  });

  it("GET /stats/trend responde 404 si la competencia no existe", async () => {
    const { app } = appWithJobs([]);
    const response = await app.inject({ method: "GET", url: "/stats/trend/999" });
    expect(response.statusCode).toBe(404);
  });

  it("cachea ranking público para la misma query", async () => {
    let calls = 0;
    const { app } = appWithJobs([]);
    // Cada buildApp conserva un caché aislado para los datos públicos.
    const cachedApp = buildApp({
      listJobs: async () => ({ total: 0, items: [] }),
      wildcardProfile: async () => ({ sampleSize: 40, insufficientData: false, days: 90, threshold: 0.5, items: [], topItems: [], topRequirements: [], topRoles: [], topByType: { technology: [], soft_skill: [], certification: [], evidence: [] }, expectations: { avgRequired: 0, avgNice: 0, core: [], nice: [], certifications: [] } }),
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
});

