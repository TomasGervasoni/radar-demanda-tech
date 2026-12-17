import { describe, expect, it, vi } from "vitest";
import type pg from "pg";
import { pendingJobs } from "./repository.ts";

describe("pendingJobs", () => {
  it("devuelve el sector de cada oferta pendiente", async () => {
    const query = vi.fn(async (_sql: string, _params?: unknown[]) => ({
      rows: [{ id: 7, title: "Contable", description: "Oferta de prueba", sector: "admin" }],
    }));
    const db = { query } as unknown as pg.Pool;

    const jobs = await pendingJobs(db, 10);

    expect(jobs).toEqual([{ id: 7, title: "Contable", description: "Oferta de prueba", sector: "admin" }]);
    const sql = query.mock.calls[0]?.[0] ?? "";
    expect(sql).toMatch(/SELECT\s+id,\s*title,\s*description,\s*sector\s+FROM\s+job/i);
  });
});
