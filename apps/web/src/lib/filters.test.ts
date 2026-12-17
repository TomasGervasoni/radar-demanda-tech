// Tests generados por Ollama (qwen2.5-coder:7b), revisados por Claude.
import { describe, expect, it } from "vitest";
import { ADMIN_PROFILES, ADMIN_ROLE_NAMES } from "@radar/shared";
import { ADMIN_PROFILE_OPTIONS, parseFilters } from "./filters.ts";

describe("perfiles de Administración", () => {
  it("usa exactamente el catálogo compartido de perfiles y nombres", () => {
    expect(ADMIN_PROFILE_OPTIONS.map((option) => option.value)).toEqual([...ADMIN_PROFILES]);
    for (const option of ADMIN_PROFILE_OPTIONS) {
      expect(option.label).toBe(ADMIN_ROLE_NAMES[option.value]);
    }
  });
});

describe("parseFilters", () => {
  it("sin parámetros devuelve { days: 90 } sin profile", () => {
    const result = parseFilters({});
    expect(result).toEqual({ days: 90 });
  });

  it("profile 'backend' y country 'Argentina' se conservan", () => {
    const result = parseFilters({ profile: "backend", country: "Argentina" });
    expect(result).toEqual({ profile: "backend", country: "Argentina", days: 90 });
  });

  it("un profile inválido ('chef') hace que se ignore todo y vuelva { days: 90 }", () => {
    const result = parseFilters({ profile: "chef" });
    expect(result).toEqual({ days: 90 });
  });

  it("si un parámetro viene como array (['backend','data']) toma el primero", () => {
    const result = parseFilters({ profile: ["backend", "data"] });
    expect(result).toEqual({ profile: "backend", days: 90 });
  });

  it("days '30' se convierte al número 30", () => {
    const result = parseFilters({ days: "30" });
    expect(result).toEqual({ days: 30 });
  });
});

