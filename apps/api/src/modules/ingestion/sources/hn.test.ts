// Tests generados por Ollama (qwen2.5-coder:7b), revisados y corregidos por Claude.
import type { JobInput } from "@radar/shared";
import { describe, expect, it } from "vitest";
import { JobInputSchema } from "@radar/shared";
import { parseRawJob, toJobInput } from "./hn.ts";

// Oferta inventada con la misma forma que devuelve la API (no se copian avisos reales).
function rawJob(overrides: Record<string, unknown> = {}): unknown {
  return {
    id: 1,
    by: "user",
    text: "Acme | Frontend Developer | San Francisco | REMOTE",
    time: 1796083200,
    deleted: false,
    dead: false,
    ...overrides,
  };
}

function convert(overrides: Record<string, unknown> = {}): JobInput {
  const parsed = parseRawJob(rawJob(overrides));
  if (parsed === null) throw new Error("La oferta de prueba debería ser válida");
  const jobInput = toJobInput(parsed);
  if (jobInput === null) throw new Error("toJobInput debería devolver una oferta no nula");
  return jobInput;
}

describe("Hacker News: toJobInput", () => {
  it("produce una oferta que cumple el esquema compartido", () => {
    expect(JobInputSchema.safeParse(convert()).success).toBe(true);
  });

  it("guarda fuente, id externo y enlace original", () => {
    const job = convert();
    expect(job.source).toBe("hn");
    expect(job.externalId).toBe("1");
    expect(job.originalUrl).toBe("https://news.ycombinator.com/item?id=1");
  });

  it("convierte la fecha de segundos Unix a Date", () => {
    expect(convert().publishedAt.toISOString()).toBe("2026-12-01T00:00:00.000Z");
  });

  it("mapea jobType freelance vs employment", () => {
    const jobFreelance = convert({ text: "Acme | Freelance Designer | Freelance" });
    expect(jobFreelance.jobType).toBe("freelance");

    const jobEmployment = convert({ text: "Acme | UX Designer | New York | REMOTE" });
    expect(jobEmployment.jobType).toBe("employment");
  });

  it("devuelve null cuando corresponde (no tech, o borrado/sin formato en hn)", () => {
    for (const overrides of [{ text: "Not a job posting" }, { deleted: true }, { dead: true }]) {
      const parsed = parseRawJob(rawJob(overrides));
      expect(parsed === null ? null : toJobInput(parsed)).toBeNull();
    }
  });
});

