// Tests generados por Ollama (qwen2.5-coder:7b), revisados y corregidos por Claude.
import type { JobInput } from "@radar/shared";
import { describe, expect, it } from "vitest";
import { JobInputSchema } from "@radar/shared";
import { parseRawJob, toJobInput } from "./remotive.ts";

// Oferta inventada con la misma forma que devuelve la API (no se copian avisos reales).
function rawJob(overrides: Record<string, unknown> = {}): unknown {
  return {
    id: 12345,
    url: "https://remotive.com/jobs/12345",
    title: "Backend Developer",
    company_name: "Acme",
    category: "Software Development",
    job_type: "full-time",
    publication_date: "2026-12-01T00:00:00",
    candidate_required_location: "Remote",
    description: "<ul><li>Node.js</li><li>PostgreSQL</li></ul>",
    ...overrides,
  };
}

function convert(overrides: Record<string, unknown> = {}): JobInput {
  const parsed = parseRawJob(rawJob(overrides));
  if (parsed === null) throw new Error("La oferta de prueba debería ser válida");
  const jobInput = toJobInput(parsed);
  if (jobInput === null) throw new Error("La oferta no debería ser null");
  return jobInput;
}

describe("Remotive: toJobInput", () => {
  it("produce una oferta que cumple el esquema compartido", () => {
    expect(JobInputSchema.safeParse(convert()).success).toBe(true);
  });

  it("guarda fuente, id externo y enlace original", () => {
    const job = convert();
    expect(job.source).toBe("remotive");
    expect(job.externalId).toBe("12345");
    expect(job.originalUrl).toBe("https://remotive.com/jobs/12345");
  });

  it("convierte el HTML a texto e incluye la descripción", () => {
    const job = convert();
    expect(job.description).toContain("- Node.js");
    expect(job.description).toContain("- PostgreSQL");
    expect(job.description).not.toContain("<li>");
  });

  it("mapea jobType freelance vs employment", () => {
    const job = convert();
    expect(job.jobType).toBe("employment");
    expect(convert({ job_type: "freelance" }).jobType).toBe("freelance");
  });

  it("devuelve null cuando corresponde (no tech, o borrado/sin formato en hn)", () => {
    expect(parseRawJob({ category: "HR" })).toBeNull();
    expect(parseRawJob({ description: null })).toBeNull();
    expect(parseRawJob({ description: "" })).toBeNull();
  });

  it("convierte la fecha a Date", () => {
    const job = convert();
    expect(job.publishedAt.toISOString()).toBe("2026-12-01T00:00:00.000Z");
  });
});

