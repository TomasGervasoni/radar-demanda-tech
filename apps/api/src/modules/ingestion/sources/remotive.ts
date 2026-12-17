// Borrador generado por Ollama (qwen2.5-coder:7b), revisado y corregido por Claude.
import { z } from "zod";
import type { JobInput } from "@radar/shared";
import { htmlToText } from "../html.ts";
import { fetchJson } from "../source-adapter.ts";
import type { SourceAdapter } from "../source-adapter.ts";

/**
 * Importador de Remotive (https://remotive.com/api/remote-jobs).
 * Términos: citar a Remotive, enlazar cada oferta y consultar como máximo 4 veces por día.
 * La API devuelve todas las ofertas en una sola respuesta: una corrida = un pedido.
 */
export const REMOTIVE_API = "https://remotive.com/api/remote-jobs";

/** Categorías tech que se importan. */
const TECH_CATEGORIES = [
  "Software Development",
  "DevOps / Sysadmin",
  "Data",
  "QA",
  "Product",
  "Design",
] as const;

const RawJobSchema = z.object({
  id: z.number().int().positive(),
  url: z.url(),
  title: z.string(),
  company_name: z.string().nullish(),
  category: z.string(),
  job_type: z.string().nullish(),
  // Viene en UTC pero sin zona ("2026-12-04T16:53:08"), por eso no se usa z.iso.datetime().
  publication_date: z.string().min(1),
  candidate_required_location: z.string().nullish(),
  description: z.string().nullish(),
});
type RawJob = z.infer<typeof RawJobSchema>;

export const RemotiveResponseSchema = z.object({ jobs: z.array(z.unknown()) });

/** Valida una oferta cruda; devuelve null si no tiene la forma esperada. */
export function parseRawJob(raw: unknown): RawJob | null {
  const result = RawJobSchema.safeParse(raw);
  return result.success ? result.data : null;
}

/** Convierte una oferta de Remotive a nuestra forma; null si no es tech. */
export function toJobInput(raw: RawJob): JobInput | null {
  if (!TECH_CATEGORIES.some((category) => category === raw.category)) return null;
  const countries = (raw.candidate_required_location ?? "")
    .split(",")
    .map((c) => c.trim())
    .filter((c) => c !== "");
  const jobType = raw.job_type ?? "";

  return {
    source: "remotive",
    externalId: String(raw.id),
    title: raw.title.trim(),
    description: htmlToText(raw.description ?? ""),
    originalUrl: raw.url,
    company: raw.company_name?.trim() || null,
    countries: countries.length > 0 ? countries : ["Worldwide"],
    workMode: "remote",
    jobType: jobType === "freelance" || jobType === "contract" ? "freelance" : "employment",
    seniority: null, // Remotive no lo informa
    // El sueldo es texto libre ("$50-$75 /hour") y poco confiable: no se usa.
    salaryMin: null,
    salaryMax: null,
    currency: null,
    salaryPeriod: null,
    publishedAt: new Date(`${raw.publication_date}Z`),
    sector: "it",
  };
}

/** Adaptador de Remotive para el importador genérico. */
export const remotiveAdapter: SourceAdapter = {
  slug: "remotive",
  sector: "it",
  async *fetchPages(log) {
    const body = RemotiveResponseSchema.parse(await fetchJson(REMOTIVE_API));
    log(`  remotive: ${body.jobs.length} ofertas en un solo pedido`);
    yield body.jobs;
  },
  toJobInput(raw) {
    const parsed = parseRawJob(raw);
    return parsed === null ? null : toJobInput(parsed);
  },
};
