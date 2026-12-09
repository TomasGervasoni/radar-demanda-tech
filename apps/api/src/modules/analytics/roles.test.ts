import { describe, expect, it, vi } from "vitest";
import type pg from "pg";
import { rolesReport } from "./roles.ts";

vi.mock("./repository.ts", () => ({
  sampleSize: vi.fn(async (_db: pg.Pool, _where: string, params: unknown[]) => {
    const profile = params[1];
    const sizes: Record<string, number> = { backend: 2, frontend: 2, fullstack: 0, mobile: 1 };
    return typeof profile === "string" ? (sizes[profile] ?? 0) : 0;
  }),
  competencyCounts: vi.fn(async (_db: pg.Pool, _where: string, params: unknown[]) => {
    const profile = params[1];
    if (profile !== "backend") return [];
    return [
      { competency_id: 1, competency_name: "Menos", competency_type: "technology", jobs: "1", required_jobs: "1" },
      { competency_id: 2, competency_name: "Más", competency_type: "technology", jobs: "2", required_jobs: "2" },
    ];
  }),
}));

describe("rolesReport", () => {
  it("calcula los roles con pocas ofertas y los ordena por cantidad y nombre", async () => {
    const { roles } = await rolesReport({} as pg.Pool);
    expect(roles.slice(0, 4).map((role) => role.slug)).toEqual(["backend", "frontend", "mobile", "data"]);
    expect(roles.find((role) => role.slug === "backend")?.insufficientData).toBe(false);
    expect(roles.find((role) => role.slug === "backend")?.technologies.map((item) => item.competency.name)).toEqual(["Más", "Menos"]);
    expect(roles.find((role) => role.slug === "fullstack")?.insufficientData).toBe(true);
  });
});
