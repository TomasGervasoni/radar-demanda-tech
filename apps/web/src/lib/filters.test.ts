// Tests generados por Ollama (qwen2.5-coder:7b), revisados por Claude.
import { describe, expect, it } from "vitest";
import { parseFilters } from "./filters.ts";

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

