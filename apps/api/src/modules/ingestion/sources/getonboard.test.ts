import { describe, expect, it } from "vitest";
import { JobInputSchema } from "@radar/shared";
import {
  GETONBOARD_ADMIN_CATEGORIES,
  getOnBoardAdapter,
  getOnBoardAdminAdapter,
  parseRawJob,
  toJobInput,
} from "./getonboard.ts";

// Oferta inventada con la misma forma que devuelve la API (no se copian avisos reales).
function rawJob(overrides: Record<string, unknown> = {}): unknown {
  return {
    id: "backend-dev-acme",
    type: "job",
    attributes: {
      title: " Backend Developer ",
      description: "<ul><li>Node.js</li><li>PostgreSQL</li></ul>",
      functions: "<p>Construir APIs</p>",
      desirable: "<ul><li>Docker</li></ul>",
      remote_modality: "fully_remote",
      countries: ["Remote"],
      min_salary: 2000,
      max_salary: 2500,
      published_at: 1796083200, // 2026-12-01T00:00:00Z
      modality: { data: { id: 1, type: "modality" } },
      seniority: { data: { id: 2, type: "seniority" } },
      company: { data: { id: "acme", type: "company", attributes: { name: "Acme" } } },
      ...overrides,
    },
    links: { public_url: "https://www.getonbrd.com/jobs/backend-dev-acme" },
  };
}

function convert(overrides: Record<string, unknown> = {}) {
  const parsed = parseRawJob(rawJob(overrides));
  if (parsed === null) throw new Error("la oferta de prueba debería ser válida");
  return toJobInput(parsed);
}

describe("Get on Board: toJobInput", () => {
  it("produce una oferta que cumple el esquema compartido", () => {
    expect(JobInputSchema.safeParse(convert()).success).toBe(true);
  });

  it("guarda fuente, id externo y enlace original (RN-15, RN-18)", () => {
    const job = convert();
    expect(job.source).toBe("getonboard");
    expect(job.externalId).toBe("backend-dev-acme");
    expect(job.originalUrl).toBe("https://www.getonbrd.com/jobs/backend-dev-acme");
  });

  it("convierte el HTML a texto e incluye los deseables", () => {
    const job = convert();
    expect(job.description).toContain("- Node.js");
    expect(job.description).toContain("Deseables:");
    expect(job.description).not.toContain("<li>");
  });

  it("mapea seniority, modalidad y tipo", () => {
    const job = convert();
    expect(job.seniority).toBe("junior");
    expect(job.workMode).toBe("remote");
    expect(job.jobType).toBe("employment");
    expect(convert({ modality: { data: { id: 3 } } }).jobType).toBe("freelance");
    expect(convert({ remote_modality: "no_remote" }).workMode).toBe("on_site");
  });

  it("deja el sueldo vacío si la oferta no lo publica", () => {
    const job = convert({ min_salary: null, max_salary: null });
    expect(job.currency).toBeNull();
    expect(job.salaryPeriod).toBeNull();
  });

  it("convierte la fecha de segundos Unix a Date", () => {
    expect(convert().publishedAt.toISOString()).toBe("2026-12-01T00:00:00.000Z");
  });

  it("rechaza una oferta sin enlace público", () => {
    expect(parseRawJob({ id: "x", attributes: {}, links: {} })).toBeNull();
  });
});

describe("adaptadores de Get on Board", () => {
  it("mantiene Get on Board como fuente de IT", () => {
    expect(getOnBoardAdapter.sector).toBe("it");
    expect(getOnBoardAdapter.toJobInput(rawJob())).toEqual(expect.objectContaining({ sector: "it" }));
  });

  it("agrega un adaptador de Administración con las categorías administrativas", () => {
    expect(getOnBoardAdminAdapter.sector).toBe("admin");
    expect(GETONBOARD_ADMIN_CATEGORIES).toEqual([
      "operations-management",
      "hr",
      "sales",
      "digital-marketing",
      "advertising-media",
      "customer-support",
      "education-coaching",
    ]);
    expect(getOnBoardAdminAdapter.toJobInput(rawJob())).toEqual(expect.objectContaining({ sector: "admin" }));
  });
});
