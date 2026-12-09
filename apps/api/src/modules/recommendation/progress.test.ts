import { describe, expect, it } from "vitest";
import type { PlanStep, WildcardProfile } from "@radar/shared";
import { buildProgress } from "./progress.ts";

// Borrador de Ollama corregido: faltaban campos de los tipos y las expectativas no seguían la regla.
const ref = (id: number) => ({ id, name: `C${id}`, type: "technology" as const });
const wildcard = (ids: number[]): WildcardProfile => ({
  sampleSize: 40, insufficientData: false, days: 90, threshold: 0.5, topItems: [], topRequirements: [], topRoles: [], topByType: { technology: [], soft_skill: [], certification: [], evidence: [] }, expectations: { avgRequired: 0, avgNice: 0, core: [], nice: [], certifications: [] },
  items: ids.map((id) => ({ competency: ref(id), jobs: 30, share: 0.75 })),
});
const step = (id: number, unlocksJobs: number, cost: PlanStep["cost"] = null): PlanStep =>
  ({ competency: ref(id), unlocksJobs, avgSalaryUsd: null, cost });

describe("buildProgress", () => {
  it("calcula el avance con lo que tiene y lo que falta", () => {
    const result = buildProgress(wildcard([1, 2, 3, 4]), new Set([1, 3]), []);
    expect(result.percent).toBe(50);
    expect(result.have.map((c) => c.id)).toEqual([1, 3]);
    expect(result.missing.map((c) => c.id)).toEqual([2, 4]);
  });

  it("ordena el plan por ofertas que desbloquea y, ante empate, lo gratuito primero", () => {
    const result = buildProgress(wildcard([1, 2, 3, 4]), new Set(), [step(1, 2, "paid"), step(2, 2, "free"), step(3, 5)]);
    expect(result.plan.map((s) => s.competency.id)).toEqual([3, 2, 1, 4]);
    expect(result.plan[3]?.unlocksJobs).toBe(0);
  });

  it("qué aprender después excluye el Perfil comodín, lo que ya tiene y lo que no desbloquea nada", () => {
    const unlocks = [step(1, 9), step(10, 8), step(11, 7), step(12, 0), ...[13, 14, 15, 16, 17].map((id) => step(id, 3))];
    const result = buildProgress(wildcard([1]), new Set([10]), unlocks);
    expect(result.nextToLearn.map((s) => s.competency.id)).toEqual([11, 13, 14, 15, 16]);
  });

  it("sin Perfil comodín el avance es 0", () => {
    expect(buildProgress(wildcard([]), new Set([1]), []).percent).toBe(0);
  });
});

