import { afterAll, beforeAll, beforeEach, describe, expect, it } from "vitest";
import Fastify from "fastify";
import type { FastifyInstance } from "fastify";
import cookie from "@fastify/cookie";
import rateLimit from "@fastify/rate-limit";
import type pg from "pg";
import type { Sector } from "@radar/shared";
import { registerIdentityRoutes } from "./routes.ts";

interface UserRow {
  id: number;
  email: string;
  password_hash: string;
  role: "user" | "admin";
  sector: Sector;
  seniority: null;
  work_modes: string[];
  countries: string[];
}

const users: UserRow[] = [];

const db = {
  query: async (text: string, params: unknown[] = []) => {
    if (text.includes("INSERT INTO app_user")) {
      const email = String(params[0]).toLowerCase();
      if (users.some((user) => user.email === email)) return { rows: [] };
      const user: UserRow = {
        id: users.length + 1,
        email,
        password_hash: String(params[1]),
        role: "user",
        sector: params[2] as Sector,
        seniority: null,
        work_modes: [],
        countries: [],
      };
      users.push(user);
      return { rows: [user] };
    }
    if (text.includes("SELECT * FROM app_user WHERE lower(email)")) {
      const email = String(params[0]).toLowerCase();
      return { rows: users.filter((user) => user.email === email) };
    }
    if (text.includes("SELECT count(*) AS n FROM login_attempt")) return { rows: [{ n: "0" }] };
    return { rows: [] };
  },
} as unknown as pg.Pool;

describe("autenticación por sector", () => {
  let app: FastifyInstance;

  beforeAll(async () => {
    process.env["JWT_SECRET"] = "x".repeat(40);
    app = Fastify();
    await app.register(cookie);
    await app.register(rateLimit, { global: false });
    registerIdentityRoutes(app, db);
    await app.ready();
  });

  beforeEach(() => {
    users.length = 0;
  });

  afterAll(async () => {
    await app.close();
  });

  it.each<Sector>(["it", "admin"])("registra e inicia sesión en %s", async (sector) => {
    const payload = { email: `${sector}@example.com`, password: "password123", sector };
    const registered = await app.inject({ method: "POST", url: "/auth/register", payload });
    expect(registered.statusCode).toBe(201);
    expect(registered.json().user.sector).toBe(sector);

    const loggedIn = await app.inject({ method: "POST", url: "/auth/login", payload });
    expect(loggedIn.statusCode).toBe(200);
    expect(loggedIn.json().user.sector).toBe(sector);
  });

  it("rechaza un registro sin sector o con un sector inválido", async () => {
    const base = { email: "invalid@example.com", password: "password123" };
    const missing = await app.inject({ method: "POST", url: "/auth/register", payload: base });
    const invalid = await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: { ...base, sector: "otro" },
    });
    expect(missing.statusCode).toBe(400);
    expect(invalid.statusCode).toBe(400);
    expect(users).toHaveLength(0);
  });

  it("rechaza credenciales válidas usadas en el sector incorrecto", async () => {
    const registered = await app.inject({
      method: "POST",
      url: "/auth/register",
      payload: { email: "it@example.com", password: "password123", sector: "it" },
    });
    expect(registered.statusCode).toBe(201);

    const response = await app.inject({
      method: "POST",
      url: "/auth/login",
      payload: { email: "it@example.com", password: "password123", sector: "admin" },
    });
    expect(response.statusCode).toBe(401);
  });
});
