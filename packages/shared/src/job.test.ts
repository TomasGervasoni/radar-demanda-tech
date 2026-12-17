// Borrador generado con Ollama (qwen2.5-coder:7b) y corregido a mano:
// usaba matchers que no existen en Vitest (toBeSuccess/toBeFailure),
// le faltaban los imports de tipos y la extensión .ts.
import { describe, expect, it } from "vitest";
import { JobInputSchema } from "./job.ts";
import type { JobInput } from "./job.ts";

function validJob(overrides: Partial<JobInput> = {}): JobInput {
  return {
    source: "getonboard",
    externalId: "123",
    title: "Desarrollador Backend",
    description: "Node.js y PostgreSQL",
    originalUrl: "https://www.getonbrd.com/jobs/backend-123",
    company: "Acme",
    countries: ["Argentina"],
    workMode: "remote",
    jobType: "employment",
    seniority: "junior",
    salaryMin: 1000,
    salaryMax: 1500,
    currency: "USD",
    salaryPeriod: "month",
    publishedAt: new Date("2026-12-01T00:00:00Z"),
    sector: "it",
    ...overrides,
  };
}

describe("JobInputSchema", () => {
  it("acepta una oferta válida", () => {
    expect(JobInputSchema.safeParse(validJob()).success).toBe(true);
  });

  it("rechaza un enlace original que no es una URL", () => {
    expect(JobInputSchema.safeParse(validJob({ originalUrl: "no-es-url" })).success).toBe(false);
  });

  it("rechaza un sueldo mínimo mayor que el máximo", () => {
    const result = JobInputSchema.safeParse(validJob({ salaryMin: 2000, salaryMax: 1000 }));
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.path).toEqual(["salaryMin"]);
  });

  it("acepta ofertas sin sueldo", () => {
    const job = validJob({ salaryMin: null, salaryMax: null, currency: null, salaryPeriod: null });
    expect(JobInputSchema.safeParse(job).success).toBe(true);
  });

  it("rechaza una fuente que no está habilitada", () => {
    const job = { ...validJob(), source: "linkedin" };
    expect(JobInputSchema.safeParse(job).success).toBe(false);
  });
});
