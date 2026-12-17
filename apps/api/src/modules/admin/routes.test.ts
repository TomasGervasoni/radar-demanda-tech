import { afterAll, beforeAll, describe, expect, it } from "vitest";
import Fastify from "fastify";
import cookie from "@fastify/cookie";
import rateLimit from "@fastify/rate-limit";
import type pg from "pg";
import { registerIdentityRoutes } from "../identity/routes.ts";
import { signAccessToken } from "../identity/tokens.ts";
import { registerAdminRoutes } from "./routes.ts";

beforeAll(() => {
  process.env["JWT_SECRET"] = "x".repeat(40);
});

async function buildTestApp(): Promise<Fastify.FastifyInstance> {
  const app = Fastify();
  await app.register(cookie);
  await app.register(rateLimit, { global: false });
  const db = {} as unknown as pg.Pool;
  registerIdentityRoutes(app, db);
  registerAdminRoutes(app, db);
  await app.ready();
  return app;
}

describe("rutas de admin", () => {
  let app: Fastify.FastifyInstance;

  beforeAll(async () => {
    app = await buildTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it("sin token GET /admin/imports responde 401", async () => {
    const response = await app.inject({ method: "GET", url: "/admin/imports" });
    expect(response.statusCode).toBe(401);
  });

  it("con token de rol 'user' GET /admin/imports responde 403", async () => {
    const token = await signAccessToken({ userId: 1, role: "user", sector: "it" });
    const response = await app.inject({
      method: "GET",
      url: "/admin/imports",
      headers: { authorization: `Bearer ${token}` },
    });
    expect(response.statusCode).toBe(403);
  });

  it("con token inválido 'Bearer basura' responde 401", async () => {
    const response = await app.inject({
      method: "GET",
      url: "/admin/imports",
      headers: { authorization: "Bearer basura" },
    });
    expect(response.statusCode).toBe(401);
  });

  it("con token de admin, POST /admin/competencies/abc/approve con body {} responde 400 (id inválido, no llega a la base)", async () => {
    const token = await signAccessToken({ userId: 1, role: "admin", sector: "it" });
    const response = await app.inject({
      method: "POST",
      url: "/admin/competencies/abc/approve",
      headers: { authorization: `Bearer ${token}` },
      payload: {},
    });
    expect(response.statusCode).toBe(400);
  });
});

