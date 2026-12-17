import { describe, expect, it, vi } from "vitest";
import type pg from "pg";
import { rolesReport } from "./roles.ts";

vi.mock("./repository.ts", () => ({
  sampleSize: vi.fn(async (_db: pg.Pool, _where: string, params: unknown[]) => {
    const profile = params[2];
    const sizes: Record<string, number> = {
      backend: 2, frontend: 2, fullstack: 0, mobile: 1,
      administracion: 3, contabilidad: 2, finanzas: 1, rrhh: 1, operaciones: 1, ventas: 1,
    };
    return typeof profile === "string" ? (sizes[profile] ?? 0) : 0;
  }),
  competencyCounts: vi.fn(async (_db: pg.Pool, _where: string, params: unknown[]) => {
    const profile = params[2];
    if (profile !== "backend") return [];
    return [
      { competency_id: 1, competency_name: "Menos", competency_type: "technology", jobs: "1", required_jobs: "1" },
      { competency_id: 2, competency_name: "Más", competency_type: "technology", jobs: "2", required_jobs: "2" },
    ];
  }),
}));

describe("rolesReport", () => {
  it("calcula los roles de IT con pocas ofertas y los ordena por cantidad y nombre", async () => {
    const { roles } = await rolesReport({} as pg.Pool, 90, "it");
    expect(roles.slice(0, 4).map((role) => role.slug)).toEqual(["backend", "frontend", "mobile", "data"]);
    expect(roles.find((role) => role.slug === "backend")?.insufficientData).toBe(false);
    expect(roles.find((role) => role.slug === "backend")?.technologies.map((item) => item.competency.name)).toEqual(["Más", "Menos"]);
    expect(roles.find((role) => role.slug === "fullstack")?.insufficientData).toBe(true);
  });

  it("usa únicamente los roles del sector Administración y sus nombres", async () => {
    const { roles } = await rolesReport({} as pg.Pool, 90, "admin");
    expect(roles.map((role) => role.slug)).toEqual([
      "administracion", "contabilidad", "finanzas", "operaciones", "rrhh", "ventas",
    ]);
    expect(roles.find((role) => role.slug === "administracion")?.name).toBe("Administración");
    expect(roles.find((role) => role.slug === "contabilidad")?.name).toBe("Contabilidad");
  });
});
