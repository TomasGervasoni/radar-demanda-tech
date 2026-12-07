// Tests generados por Ollama (qwen2.5-coder:7b), revisados y corregidos por Claude.
import type { JobInput } from "@radar/shared";
import { describe, expect, it } from "vitest";
import { JobInputSchema } from "@radar/shared";
import { parseRawJob, toJobInput } from "./himalayas.ts";

// Oferta inventada con la misma forma que devuelve la API (no se copian avisos reales).
function rawJob(overrides: Record<string, unknown> = {}): unknown {
  return {
    title: " Desarrollador Frontend ",
    companyName: "Tech Innovations",
    employmentType: "freelance",
    minSalary: 1500,
    maxSalary: 2000,
    salaryPeriod: "monthly",
    seniority: ["mid-level"],
    parentCategories: ["software engineering"],
    description: "<ul><li>React</li><li>JavaScript</li></ul>",
    pubDate: 1796083200, // 2026-12-01T00:00:00Z
    applicationLink: "https://www.himalayas.app/jobs/frontend-dev-techinnovations",
    guid: "frontend-dev-techinnovations",
    ...overrides,
  };
}

function convert(overrides: Record<string, unknown> = {}): JobInput {
  const parsed = parseRawJob(rawJob(overrides));
  if (parsed === null) throw new Error("la oferta de prueba debería ser válida");
  const jobInput = toJobInput(parsed);
  if (jobInput === null) throw new Error("la conversión debería devolver un JobInput válido");
  return jobInput;
}

describe("Himalayas: toJobInput", () => {
  it("produce una oferta que cumple el esquema compartido", () => {
    expect(JobInputSchema.safeParse(convert()).success).toBe(true);
  });

  it("guarda fuente, id externo y enlace original (RN-15, RN-18)", () => {
    const job = convert();
    expect(job.source).toBe("himalayas");
    expect(job.externalId).toBe("frontend-dev-techinnovations");
    expect(job.originalUrl).toBe("https://www.himalayas.app/jobs/frontend-dev-techinnovations");
  });

  it("convierte el HTML a texto e incluye los deseables", () => {
    const job = convert();
    expect(job.description).toContain("- React");
    expect(job.description).toContain("- JavaScript");
    expect(job.description).not.toContain("<li>");
  });

  it("mapea seniority, modalidad y tipo", () => {
    const job = convert();
    expect(job.seniority).toBe("semi_senior");
    expect(job.workMode).toBe("remote");
    expect(job.jobType).toBe("freelance");
    expect(convert({ employmentType: "contract" }).jobType).toBe("freelance");
    expect(convert({ employmentType: "full-time" }).jobType).toBe("employment");
  });

  it("deja el sueldo vacío si la oferta no lo publica", () => {
    const job = convert({ minSalary: null, maxSalary: null });
    expect(job.salaryMin).toBeNull();
    expect(job.salaryMax).toBeNull();
    expect(job.currency).toBeNull();
    expect(job.salaryPeriod).toBeNull();
  });

  it("convierte la fecha de segundos Unix a Date", () => {
    expect(convert().publishedAt.toISOString()).toBe("2026-12-01T00:00:00.000Z");
  });

  it("rechaza una oferta sin enlace público", () => {
    expect(parseRawJob({ title: "x", companyName: "Tech Innovations", employmentType: "freelance" })).toBeNull();
  });

  it("deja el trabajo como no técnico si no contiene categorías tech", () => {
    const parsed = parseRawJob(rawJob({ parentCategories: ["Sales"] }));
    expect(parsed === null ? null : toJobInput(parsed)).toBeNull();
  });
});

