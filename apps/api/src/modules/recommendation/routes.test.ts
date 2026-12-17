import { beforeAll, afterAll, describe, expect, it, vi } from "vitest";
import Fastify from "fastify";
import type { FastifyInstance, InjectOptions } from "fastify";
import type pg from "pg";
import type { Sector } from "@radar/shared";

vi.mock("../identity/session.ts", () => ({
  requestSector: vi.fn(async () => "admin" as Sector),
}));

const { registerRecommendationRoutes } = await import("./routes.ts");

const userRows: Array<Record<string, unknown>> = [];
const query = vi.fn(async (sql: string, _params?: unknown[]) => {
  if (sql.includes("FROM app_user")) return { rows: userRows };
  return { rows: [] };
});
const db = { query } as unknown as pg.Pool;

async function buildTestApp(): Promise<FastifyInstance> {
  const app = Fastify();
  app.decorateRequest("auth", null);
  app.addHook("onRequest", async (request) => {
    request.auth = { userId: 4, role: "user", sector: "admin" };
  });
  registerRecommendationRoutes(app, db);
  await app.ready();
  return app;
}

interface ProtectedRequest {
  method: "GET" | "POST" | "PUT";
  url: string;
  payload?: Record<string, unknown> | unknown[];
}

const protectedRequests: ProtectedRequest[] = [
  { method: "GET", url: "/me/role-fit" },
  { method: "POST", url: "/me/competencies/from-cv", payload: {} },
  { method: "GET", url: "/me/competencies" },
  { method: "PUT", url: "/me/competencies", payload: [] },
  { method: "GET", url: "/me/feed" },
  { method: "POST", url: "/me/applications", payload: { results: [] } },
  { method: "GET", url: "/me/progress" },
  { method: "PUT", url: "/me/tracking/1", payload: { status: "favorite" } },
];

describe("aislamiento de sesión por sector", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    app = await buildTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it.each(protectedRequests)("rechaza $method $url si el token y la cuenta no coinciden", async ({ method, url, payload }) => {
    userRows.length = 0;
    userRows.push({
      id: 4,
      email: "cuenta@example.com",
      password_hash: "hash",
      role: "user",
      sector: "it",
      seniority: null,
      work_modes: [],
      countries: [],
    });

    const options: InjectOptions = payload === undefined ? { method, url } : { method, url, payload };
    const response = await app.inject(options);

    expect(response.statusCode).toBe(401);
    expect(response.json<{ error: string }>().error).toBe("La sesión no coincide con el sector de la cuenta");
  });

  it("usa el sector de la sesión para el catálogo público", async () => {
    userRows.length = 0;
    const response = await app.inject({ method: "GET", url: "/competencies?q=Excel" });

    expect(response.statusCode).toBe(200);
    const catalogCall = query.mock.calls.find((call) => String(call[0]).includes("FROM competency c"));
    expect(catalogCall).toBeDefined();
    expect(catalogCall?.[1]).toContain("admin");
  });
});
