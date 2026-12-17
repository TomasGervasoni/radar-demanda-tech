import { z } from "zod";
// Borrador generado por Ollama (qwen2.5-coder:7b), revisado y corregido por Claude.
import type { JobInput, SalaryPeriod, Seniority } from "@radar/shared";
import { htmlToText } from "../html.ts";
import { fetchJson, sleep } from "../source-adapter.ts";
import type { SourceAdapter } from "../source-adapter.ts";

/**
 * Importador de Himalayas (https://himalayas.app/jobs/api).
 * Términos: citar a Himalayas y enlazar cada oferta a su página original (RN-18).
 */
export const HIMALAYAS_API = "https://himalayas.app/jobs/api";

/** Palabras que marcan una categoría tech. */
const TECH_PARENT_CATEGORIES = [
  "software engineering",
  "data science",
  "devops",
  "developer",
  "engineering",
  "cybersecurity",
  "qa",
  "machine learning",
  "artificial intelligence",
  "database",
  "cloud",
  "security",
  "information technology",
  "it support",
  "infrastructure",
  "analytics",
  "product",
  "design",
] as const;

const RawJobSchema = z.object({
  title: z.string(),
  companyName: z.string().nullish(),
  employmentType: z.string().nullish(),
  minSalary: z.number().nullish(),
  maxSalary: z.number().nullish(),
  salaryPeriod: z.string().nullish(),
  seniority: z.array(z.string()).nullish(),
  currency: z.string().nullish(),
  locationRestrictions: z.array(z.string()).nullish(),
  parentCategories: z.array(z.string()).nullish(),
  description: z.string().nullish(),
  pubDate: z.number(),
  applicationLink: z.url(),
  guid: z.string().min(1),
});
type RawJob = z.infer<typeof RawJobSchema>;

export const HimalayasPageSchema = z.object({
  nextCursor: z.string().nullable(),
  jobs: z.array(z.unknown()),
});

const MAX_PAGES = 30;
const PAUSE_MS = 1100; // límite de la API: 60 pedidos por minuto

const SENIORITY_MAP: Readonly<Record<string, Seniority>> = {
  "entry-level": "junior",
  junior: "junior",
  "mid-level": "semi_senior",
  senior: "senior",
  manager: "expert",
  director: "expert",
  executive: "expert",
};

const SALARY_PERIOD_MAP: Readonly<Record<string, SalaryPeriod>> = {
  annual: "year",
  monthly: "month",
  hourly: "hour",
};

function isTech(parentCategories: readonly string[]): boolean {
  return parentCategories.some((category) =>
    TECH_PARENT_CATEGORIES.some((word) => category.toLowerCase().includes(word)),
  );
}

/** Valida una oferta cruda; devuelve null si no tiene la forma esperada. */
export function parseRawJob(raw: unknown): RawJob | null {
  const result = RawJobSchema.safeParse(raw);
  return result.success ? result.data : null;
}

/** Convierte una oferta de Himalayas a nuestra forma normalizada. */
export function toJobInput(raw: RawJob): JobInput | null {
  if (!isTech(raw.parentCategories ?? [])) return null;
  const hasSalary = raw.minSalary != null || raw.maxSalary != null;
  const employmentType = (raw.employmentType ?? "").toLowerCase();
  const isFreelance = ["contract", "freelance", "temporary"].some((w) => employmentType.includes(w));
  const firstSeniority = raw.seniority?.[0]?.toLowerCase();
  const countries = (raw.locationRestrictions ?? []).map((c) => c.trim()).filter((c) => c !== "");

  return {
    source: "himalayas",
    externalId: raw.guid,
    title: raw.title.trim(),
    description: htmlToText(raw.description ?? ""),
    originalUrl: raw.applicationLink,
    company: raw.companyName?.trim() || null,
    countries: countries.length > 0 ? countries : ["Worldwide"],
    workMode: "remote", // Himalayas publica solo trabajos remotos
    jobType: isFreelance ? "freelance" : "employment",
    seniority: firstSeniority === undefined ? null : (SENIORITY_MAP[firstSeniority] ?? null),
    salaryMin: raw.minSalary ?? null,
    salaryMax: raw.maxSalary ?? null,
    currency: hasSalary ? (raw.currency?.toUpperCase() ?? null) : null,
    salaryPeriod: hasSalary ? (SALARY_PERIOD_MAP[(raw.salaryPeriod ?? "").toLowerCase()] ?? null) : null,
    publishedAt: new Date(raw.pubDate * 1000),
    sector: "it",
  };
}

export function pageUrl(cursor: string | null): string {
  const params = new URLSearchParams({ limit: "100" });
  if (cursor) {
    params.set("cursor", cursor);
  }
  return `${HIMALAYAS_API}?${params}`;
}

/** Adaptador de Himalayas para el importador genérico. */
export const himalayasAdapter: SourceAdapter = {
  slug: "himalayas",
  sector: "it",
  async *fetchPages(log) {
    let cursor: string | null = null;
    for (let page = 1; page <= MAX_PAGES; page++) {
      const body = HimalayasPageSchema.parse(await fetchJson(pageUrl(cursor)));
      log(`  himalayas: página ${page} de ${MAX_PAGES} como máximo`);
      yield body.jobs;
      if (body.nextCursor === null) return;
      cursor = body.nextCursor;
      await sleep(PAUSE_MS);
    }
  },
  toJobInput(raw) {
    const parsed = parseRawJob(raw);
    return parsed === null ? null : toJobInput(parsed);
  },
};

