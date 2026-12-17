import { describe, expect, it, vi } from "vitest";
import type pg from "pg";
import type { JobInput } from "@radar/shared";
import { closeUnseenJobs, listJobs, upsertJob } from "./repository.ts";

function adminJob(): JobInput {
  return {
    source: "getonboard",
    externalId: "job-1",
    title: "Contable",
    description: "Oferta de prueba",
    originalUrl: "https://www.getonbrd.com/jobs/job-1",
    company: "Acme",
    countries: ["Remote"],
    workMode: "remote",
    jobType: "employment",
    seniority: "junior",
    salaryMin: null,
    salaryMax: null,
    currency: null,
    salaryPeriod: null,
    publishedAt: new Date("2026-12-01T00:00:00.000Z"),
    sector: "admin",
  };
}

describe("upsertJob", () => {
  it("guarda el sector de la oferta y no lo cambia al actualizar", async () => {
    const query = vi.fn(async (_sql: string, _params?: unknown[]) => ({ rows: [{ inserted: true }] }));
    const db = { query } as unknown as pg.Pool;

    await upsertJob(db, 3, adminJob());

    expect(query).toHaveBeenCalledOnce();
    const sql = query.mock.calls[0]?.[0] ?? "";
    const params = query.mock.calls[0]?.[1] ?? [];
    expect(sql).toMatch(/INSERT INTO job\s*\([\s\S]*sector/i);
    expect(sql).not.toMatch(/sector\s*=\s*EXCLUDED\.sector/i);
    expect(params).toContain("admin");
  });
});

describe("closeUnseenJobs", () => {
  it("cierra solo ofertas de la fuente y del sector de la corrida", async () => {
    const query = vi.fn(async (_sql: string, _params?: unknown[]) => ({ rowCount: 2 }));
    const db = { query } as unknown as pg.Pool;
    const startedAt = new Date("2026-12-01T00:00:00.000Z");

    await closeUnseenJobs(db, 3, startedAt, "admin");

    expect(query).toHaveBeenCalledOnce();
    const sql = query.mock.calls[0]?.[0] ?? "";
    const params = query.mock.calls[0]?.[1] ?? [];
    expect(sql).toMatch(/source_id\s*=\s*\$1/i);
    expect(sql).toMatch(/sector\s*=\s*\$3/i);
    expect(params).toEqual([3, startedAt, "admin"]);
  });
});

describe("listJobs", () => {
  it("filtra por sector tanto en el listado como en el total", async () => {
    const query = vi.fn(async (sql: string, _params?: unknown[]) => {
      if (sql.includes("count(*)")) return { rows: [{ total: "1" }] };
      return { rows: [] };
    });
    const db = { query } as unknown as pg.Pool;

    await listJobs(db, { limit: 20, offset: 0 }, "admin");

    expect(query).toHaveBeenCalledTimes(2);
    for (const call of query.mock.calls) {
      const sql = call[0];
      const params = call[1] ?? [];
      expect(sql).toMatch(/\bsector\s*=\s*\$\d+/i);
      expect(params).toContain("admin");
    }
  });
});
