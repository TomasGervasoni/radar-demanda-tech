import { describe, expect, it } from "vitest";
import type pg from "pg";
import { buildTopRoles, dataStatus, refreshAnalytics } from "./repository.ts";

interface QueryCall {
  text: string;
  params?: unknown[] | undefined;
}

function mockDb(calls: QueryCall[]): pg.Pool {
  return {
    query: async (text: string, params?: unknown[]) => {
      calls.push({ text, params });
      return { rows: [] };
    },
  } as unknown as pg.Pool;
}

describe("buildTopRoles", () => {
  it("excluye other, ordena por cantidad y calcula share sobre el total", () => {
    expect(buildTopRoles([
      { profile: "frontend", jobs: "2" },
      { profile: "other", jobs: "5" },
      { profile: "backend", jobs: "3" },
    ], 10, "it")).toEqual([
      { slug: "backend", name: "Backend", jobs: 3, share: 0.3 },
      { slug: "frontend", name: "Frontend", jobs: 2, share: 0.2 },
    ]);
  });

  it("usa los nombres del sector Administración", () => {
    expect(buildTopRoles([
      { profile: "administracion", jobs: "3" },
      { profile: "contabilidad", jobs: "2" },
    ], 5, "admin")).toEqual([
      { slug: "administracion", name: "Administración", jobs: 3, share: 0.6 },
      { slug: "contabilidad", name: "Contabilidad", jobs: 2, share: 0.4 },
    ]);
  });
});

describe("dataStatus", () => {
  it("cuenta las ofertas del sector y deja las fuentes como datos globales", async () => {
    const calls: QueryCall[] = [];
    await dataStatus(mockDb(calls), "admin");
    const counts = calls.find((call) => call.text.includes("FROM job WHERE is_active"));
    const sources = calls.find((call) => call.text.includes("FROM source s"));
    expect(counts?.text).toContain("sector = $1");
    expect(counts?.params).toEqual(["admin"]);
    expect(sources?.text).not.toContain("sector =");
  });
});

describe("refreshAnalytics", () => {
  it("refresca primero la vista de ofertas y después la de competencias", async () => {
    const calls: QueryCall[] = [];
    await refreshAnalytics(mockDb(calls));
    expect(calls.map((call) => call.text)).toEqual([
      "REFRESH MATERIALIZED VIEW CONCURRENTLY mv_classified_job",
      "REFRESH MATERIALIZED VIEW CONCURRENTLY mv_job_competency",
    ]);
  });
});
