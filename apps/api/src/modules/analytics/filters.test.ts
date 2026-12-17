// Tests generados por Ollama (qwen2.5-coder:7b), revisados por Claude.
import { describe, expect, it } from "vitest";
import { buildFilters, isInsufficient } from "./filters.ts";
import type { StatsFilter } from "@radar/shared";

describe("buildFilters", () => {
  it("siempre empieza filtrando por el sector recibido desde el servidor", () => {
    const filter: StatsFilter = { days: 90 };
    const result = buildFilters(filter, "it");
    expect(result.where.startsWith("sector = $1 AND ")).toBe(true);
    expect(result.params).toEqual(["it", 90]);
  });

  it("con profile y country conserva la numeración de los parámetros", () => {
    const filter: StatsFilter = { days: 90, profile: "backend", country: "Argentina" };
    const result = buildFilters(filter, "admin");
    expect(result.where).toContain("sector = $1");
    expect(result.where).toContain("profile = $3");
    expect(result.where).toContain("lower($4)");
    expect(result.params).toEqual(["admin", 90, "backend", "Argentina"]);
  });

  it("firstParam = 2 deja el $1 del competency_id y numera desde $2", () => {
    const filter: StatsFilter = { days: 90, profile: "backend", country: "Argentina" };
    const result = buildFilters(filter, "it", 2);
    expect(result.where).toContain("sector = $2");
    expect(result.where).toContain("profile = $4");
    expect(result.where).toContain("lower($5)");
    expect(result.params).toEqual(["it", 90, "backend", "Argentina"]);
  });

  it("los valores nunca aparecen dentro del texto where (probar con country \"x' DROP TABLE job;--\")", () => {
    const filter: StatsFilter = { days: 90, country: "x'; DROP TABLE job;--" };
    const result = buildFilters(filter, "it");
    expect(result.where).toContain("lower($3)");
    expect(result.where).not.toContain("DROP");
    expect(result.params).toEqual(["it", 90, "x'; DROP TABLE job;--"]);
  });
});

describe("isInsufficient", () => {
  it("isInsufficient(29, 30) es true", () => {
    expect(isInsufficient(29, 30)).toBe(true);
  });

  it("isInsufficient(30, 30) es false", () => {
    expect(isInsufficient(30, 30)).toBe(false);
  });
});
