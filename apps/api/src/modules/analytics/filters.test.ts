// Tests generados por Ollama (qwen2.5-coder:7b), revisados por Claude.
import { describe, expect, it } from "vitest";
import { buildFilters, isInsufficient } from "./filters.ts";
import type { StatsFilter } from "@radar/shared";

describe('buildFilters', () => {
  it('solo days -> params [90] y where contiene $1', () => {
    const filter: StatsFilter = { days: 90 };
    const result = buildFilters(filter);
    expect(result.where).toContain('$1');
    expect(result.params).toEqual([90]);
  });

  it('con profile y country -> params [90, \'backend\', \'Argentina\'] y where contiene \'profile = $2\' y \'lower($3)\'', () => {
    const filter: StatsFilter = { days: 90, profile: 'backend', country: 'Argentina' };
    const result = buildFilters(filter);
    expect(result.where).toContain('profile = $2');
    expect(result.where).toContain('lower($3)');
    expect(result.params).toEqual([90, 'backend', 'Argentina']);
  });

  it('firstParam = 2 hace que el primer parámetro sea \'$2\'', () => {
    const filter: StatsFilter = { days: 90, profile: 'backend', country: 'Argentina' };
    const result = buildFilters(filter, 2);
    expect(result.where).toContain('$2');
    expect(result.params).toEqual([90, 'backend', 'Argentina']);
  });

  it('los valores nunca aparecen dentro del texto where (probar con country "x\' DROP TABLE job;--")', () => {
    const filter: StatsFilter = { days: 90, country: "x'; DROP TABLE job;--" };
    const result = buildFilters(filter);
    expect(result.where).toContain('lower($2)');
    expect(result.where).not.toContain("DROP");
    expect(result.params).toEqual([90, "x'; DROP TABLE job;--"]);
  });
});

describe('isInsufficient', () => {
  it('isInsufficient(29, 30) es true', () => {
    expect(isInsufficient(29, 30)).toBe(true);
  });

  it('isInsufficient(30, 30) es false', () => {
    expect(isInsufficient(30, 30)).toBe(false);
  });
});

