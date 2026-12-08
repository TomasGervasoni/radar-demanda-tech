import { describe, expect, it, vi } from "vitest";
import type pg from "pg";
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
  async *fetchPages() {
    yield [];
  },
  toJobInput: () => null,
};

describe("importSource", () => {
  it("no cierra ofertas si la fuente devuelve una lista vacía", async () => {
    await expect(importSource({} as pg.Pool, emptyAdapter, () => {})).rejects.toThrow(/ninguna oferta/);
    expect(repo.closeUnseenJobs).not.toHaveBeenCalled();
    expect(repo.finishImportRun).toHaveBeenCalledWith({}, 7, "failed", expect.anything(), expect.any(String));
  });
});
