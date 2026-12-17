import { beforeEach, describe, expect, it, vi } from "vitest";
import type pg from "pg";
import type { JobInput } from "@radar/shared";
import type { SourceAdapter } from "./source-adapter.ts";

const repo = vi.hoisted(() => ({
  closeUnseenJobs: vi.fn(async () => 3),
  finishImportRun: vi.fn(async () => undefined),
  getSourceId: vi.fn(async () => 1),
  startImportRun: vi.fn(async () => ({ id: 7, startedAt: new Date() })),
  upsertJob: vi.fn(async () => "new" as const),
}));
vi.mock("./repository.ts", () => repo);

const { importSource } = await import("./import-source.ts");

const emptyAdapter: SourceAdapter = {
  slug: "remotive",
  sector: "it",
  async *fetchPages() {
    yield [];
  },
  toJobInput: () => null,
};

function jobInput(title: string): JobInput {
  return {
    source: "getonboard",
    externalId: "job-1",
    title,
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
    sector: "it",
  };
}

describe("importSource", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("no cierra ofertas si la fuente devuelve una lista vacía", async () => {
    await expect(importSource({} as pg.Pool, emptyAdapter, () => {})).rejects.toThrow(/ninguna oferta/);
    expect(repo.closeUnseenJobs).not.toHaveBeenCalled();
    expect(repo.finishImportRun).toHaveBeenCalledWith({}, 7, "failed", expect.anything(), expect.any(String));
  });

  it("en Administración no descarta ofertas de ventas y las guarda en ese sector", async () => {
    const adminAdapter: SourceAdapter = {
      slug: "getonboard",
      sector: "admin",
      async *fetchPages() {
        yield [{}];
      },
      toJobInput: () => jobInput("Sales Manager"),
    };
    const db = {} as pg.Pool;

    await importSource(db, adminAdapter, () => {});

    expect(repo.upsertJob).toHaveBeenCalledWith(db, 1, expect.objectContaining({ title: "Sales Manager", sector: "admin" }));
    expect(repo.closeUnseenJobs).toHaveBeenCalledWith(db, 1, expect.any(Date), "admin");
  });
});
