import { describe, expect, it, vi } from "vitest";
import type pg from "pg";
import type { Me } from "@radar/shared";
import {
  addUserCompetenciesByName,
  applyResults,
  approvedNames,
  compatibleJobsByRole,
  feed,
  listUserCompetencies,
  replaceUserCompetencies,
  searchCompetencies,
  setTracking,
  unlocks,
} from "./repository.ts";

const adminUser: Me = {
  id: 4,
  email: "admin@example.com",
  role: "user",
  sector: "admin",
  seniority: null,
  workModes: [],
  countries: [],
};

describe("catálogo visible por sector", () => {
  it("busca solo competencias aprobadas del sector o compartidas", async () => {
    const query = vi.fn(async (_sql: string, _params?: unknown[]) => ({ rows: [] }));
    const db = { query } as unknown as pg.Pool;

    await searchCompetencies(db, "excel", 10, "admin");

    const sql = query.mock.calls[0]?.[0] ?? "";
    const params = query.mock.calls[0]?.[1] ?? [];
    expect(sql).toMatch(/c\.sector\s+IN\s*\(\$3,\s*'both'\)/i);
    expect(params).toEqual(["excel", 10, "admin"]);
  });

  it("devuelve solo nombres aprobados visibles en el sector", async () => {
    const query = vi.fn(async (_sql: string, _params?: unknown[]) => ({ rows: [{ name: "Excel" }] }));
    const db = { query } as unknown as pg.Pool;

    await approvedNames(db, "admin");

    const sql = query.mock.calls[0]?.[0] ?? "";
    const params = query.mock.calls[0]?.[1] ?? [];
    expect(sql).toMatch(/sector\s+IN\s*\(\$1,\s*'both'\)/i);
    expect(params).toEqual(["admin"]);
  });

  it("no lista competencias guardadas de otro sector", async () => {
    const query = vi.fn(async (_sql: string, _params?: unknown[]) => ({ rows: [] }));
    const db = { query } as unknown as pg.Pool;

    await listUserCompetencies(db, 4, "admin");

    const sql = query.mock.calls[0]?.[0] ?? "";
    const params = query.mock.calls[0]?.[1] ?? [];
    expect(sql).toMatch(/c\.sector\s+IN\s*\(\$2,\s*'both'\)/i);
    expect(params).toEqual([4, "admin"]);
  });

  it("exige que las competencias reemplazadas pertenezcan al sector visible", async () => {
    const clientQuery = vi.fn(async (_sql: string, _params?: unknown[]) => ({ rows: [] }));
    const release = vi.fn();
    const db = {
      connect: vi.fn(async () => ({ query: clientQuery, release })),
    } as unknown as pg.Pool;

    await replaceUserCompetencies(db, 4, [{ competencyId: 9, evidenceUrl: null }], "admin");

    const insertCall = clientQuery.mock.calls.find((call) => String(call[0]).includes("INSERT INTO user_competency"));
    expect(insertCall).toBeDefined();
    const sql = insertCall?.[0] ?? "";
    const params = insertCall?.[1] ?? [];
    expect(sql).toMatch(/c\.sector\s+IN\s*\(\$4,\s*'both'\)/i);
    expect(params).toEqual([4, [9], [null], "admin"]);
  });

  it("resuelve nombres y alias solo dentro del sector visible", async () => {
    const query = vi.fn(async (_sql: string, _params?: unknown[]) => ({ rows: [] }));
    const db = { query } as unknown as pg.Pool;

    await addUserCompetenciesByName(db, 4, ["Excel"], false, "admin");

    const sql = query.mock.calls[0]?.[0] ?? "";
    const params = query.mock.calls[0]?.[1] ?? [];
    expect(sql).toMatch(/c\.sector\s+IN\s*\(\$2,\s*'both'\)/i);
    expect(params).toEqual([["Excel"], "admin"]);
  });
});

describe("ofertas y plan por sector", () => {
  it("el filtro de sector aparece antes de calcular los grupos en el feed", async () => {
    const query = vi.fn(async (_sql: string, _params?: unknown[]) => ({ rows: [] }));
    const db = { query } as unknown as pg.Pool;

    await feed(db, adminUser, 20, 0, null, "admin");

    const sql = query.mock.calls[0]?.[0] ?? "";
    const params = query.mock.calls[0]?.[1] ?? [];
    const sectorFilter = sql.search(/j\.sector\s*=\s*\$\d+/i);
    const scored = sql.search(/scored\s+AS/i);
    expect(sectorFilter).toBeGreaterThanOrEqual(0);
    expect(scored).toBeGreaterThan(sectorFilter);
    expect(params).toContain("admin");
  });

  it("filtra el sector dentro del CTE de grupos al calcular los desbloqueos", async () => {
    const query = vi.fn(async (_sql: string, _params?: unknown[]) => ({ rows: [] }));
    const db = { query } as unknown as pg.Pool;

    await unlocks(db, adminUser, "admin");

    const sql = query.mock.calls[0]?.[0] ?? "";
    const params = query.mock.calls[0]?.[1] ?? [];
    expect(sql.search(/j\.sector\s*=\s*\$\d+/i)).toBeLessThan(sql.search(/scored\s+AS|unmet\s+AS/i));
    expect(params).toContain("admin");
  });

  it("filtra el sector dentro del CTE de grupos al contar ofertas compatibles", async () => {
    const query = vi.fn(async (_sql: string, _params?: unknown[]) => ({ rows: [] }));
    const db = { query } as unknown as pg.Pool;

    await compatibleJobsByRole(db, adminUser, "admin");

    const sql = query.mock.calls[0]?.[0] ?? "";
    const params = query.mock.calls[0]?.[1] ?? [];
    expect(sql.search(/j\.sector\s*=\s*\$\d+/i)).toBeLessThan(sql.search(/scored\s+AS/i));
    expect(params).toContain("admin");
  });
});

describe("seguimiento aislado por sector", () => {
  it("no guarda seguimiento de una oferta de otro sector", async () => {
    const query = vi.fn(async (_sql: string, _params?: unknown[]) => ({ rowCount: 0 }));
    const db = { query } as unknown as pg.Pool;

    await expect(setTracking(db, 4, 88, "favorite", "admin")).resolves.toBe(false);

    const sql = query.mock.calls[0]?.[0] ?? "";
    const params = query.mock.calls[0]?.[1] ?? [];
    expect(sql).toMatch(/sector\s*=\s*\$4/i);
    expect(params).toEqual([4, 88, "favorite", "admin"]);
  });

  it("informa como desconocidos los resultados de ofertas de otro sector", async () => {
    const query = vi.fn(async (sql: string, _params?: unknown[]) => {
      if (sql.includes("SELECT id FROM job")) return { rows: [{ id: 10 }] };
      return { rowCount: 1 };
    });
    const db = { query } as unknown as pg.Pool;

    const outcome = await applyResults(db, 4, [
      { id: 10, status: "applied", note: "Enviada" },
      { id: 11, status: "discarded" },
    ], "admin");

    expect(outcome).toEqual({ applied: 1, discarded: 0, skipped: 0, unknown: [11] });
    const sql = query.mock.calls[0]?.[0] ?? "";
    const params = query.mock.calls[0]?.[1] ?? [];
    expect(sql).toMatch(/sector\s*=\s*\$2/i);
    expect(params).toEqual([[10, 11], "admin"]);
  });
});
