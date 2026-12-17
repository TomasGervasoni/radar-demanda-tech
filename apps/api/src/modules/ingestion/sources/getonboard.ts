import { z } from "zod";
import type { JobInput, Sector, Seniority, WorkMode } from "@radar/shared";
import { htmlToText } from "../html.ts";
import { fetchJson, sleep } from "../source-adapter.ts";
import type { SourceAdapter } from "../source-adapter.ts";

/**
 * Importador de Get on Board (https://www.getonbrd.com/api/v0).
 * Términos: citar a Get on Board y enlazar cada oferta a su página original (RN-18).
 */
export const GETONBOARD_API = "https://www.getonbrd.com/api/v0";

/** Categorías tech que se importan. */
export const GETONBOARD_CATEGORIES = [
  "programming",
  "sysadmin-devops-qa",
  "data-science-analytics",
  "machine-learning-ai",
  "mobile-developer",
  "cybersecurity",
  "technical-support",
] as const;

/** Categorías administrativas de Get on Board. */
export const GETONBOARD_ADMIN_CATEGORIES = [
  "operations-management",
  "hr",
  "sales",
  "digital-marketing",
  "advertising-media",
  "customer-support",
  "education-coaching",
] as const;

const RelationSchema = z.object({ data: z.object({ id: z.coerce.string() }).nullable() });

/** Forma de cada oferta en la respuesta de la API: solo los campos que usamos. */
const RawJobSchema = z.object({
  id: z.string().min(1),
  attributes: z.object({
    title: z.string(),
    description: z.string().nullable(),
    functions: z.string().nullable().optional(),
    desirable: z.string().nullable().optional(),
    remote_modality: z.string().nullable(),
    countries: z.array(z.string()).nullable(),
    min_salary: z.number().nullable(),
    max_salary: z.number().nullable(),
    published_at: z.number(),
    modality: RelationSchema,
    seniority: RelationSchema,
    company: z
      .object({ data: z.object({ attributes: z.object({ name: z.string() }) }) })
      .optional(),
  }),
  links: z.object({ public_url: z.url() }),
});
export type GetOnBoardRawJob = z.infer<typeof RawJobSchema>;

export const GetOnBoardPageSchema = z.object({
  data: z.array(z.unknown()),
  meta: z.object({ page: z.number(), total_pages: z.number() }),
});

// Ids de las tablas /seniorities y /modalities de la API.
const SENIORITY_BY_ID: Readonly<Record<string, Seniority>> = {
  "1": "no_experience",
  "2": "junior",
  "3": "semi_senior",
  "4": "senior",
  "5": "expert",
};
const FREELANCE_MODALITY_ID = "3";

function toWorkMode(remoteModality: string | null): WorkMode | null {
  switch (remoteModality) {
    case "no_remote":
      return "on_site";
    case "hybrid":
      return "hybrid";
    case "fully_remote":
    case "remote_local":
    case "temporarily_remote":
      return "remote";
    default:
      return null;
  }
}

/** Valida una oferta cruda; devuelve null si no tiene la forma esperada. */
export function parseRawJob(raw: unknown): GetOnBoardRawJob | null {
  const result = RawJobSchema.safeParse(raw);
  return result.success ? result.data : null;
}

/** Convierte una oferta de Get on Board a nuestra forma normalizada. */
export function toJobInput(raw: GetOnBoardRawJob, sector: Sector = "it"): JobInput {
  const a = raw.attributes;
  const sections = [a.description, a.functions, a.desirable ? `Deseables:\n${a.desirable}` : null]
    .filter((s): s is string => typeof s === "string" && s.trim() !== "")
    .map(htmlToText);
  const hasSalary = a.min_salary !== null || a.max_salary !== null;
  const seniorityId = a.seniority.data?.id;

  return {
    source: "getonboard",
    externalId: raw.id,
    title: a.title.trim(),
    description: sections.join("\n\n"),
    originalUrl: raw.links.public_url,
    company: a.company?.data.attributes.name.trim() || null,
    countries: a.countries ?? [],
    workMode: toWorkMode(a.remote_modality),
    jobType: a.modality.data?.id === FREELANCE_MODALITY_ID ? "freelance" : "employment",
    seniority: seniorityId === undefined ? null : (SENIORITY_BY_ID[seniorityId] ?? null),
    salaryMin: a.min_salary,
    salaryMax: a.max_salary,
    // Get on Board publica los sueldos en USD por mes.
    currency: hasSalary ? "USD" : null,
    salaryPeriod: hasSalary ? "month" : null,
    publishedAt: new Date(a.published_at * 1000),
    sector,
  };
}

export function pageUrl(category: string, page: number): string {
  const expand = encodeURIComponent('["company"]');
  return `${GETONBOARD_API}/categories/${category}/jobs?per_page=100&page=${page}&expand=${expand}`;
}

function createGetOnBoardAdapter(categories: readonly string[], sector: Sector): SourceAdapter {
  return {
    slug: "getonboard",
    sector,
    async *fetchPages(log) {
      for (const category of categories) {
        let page = 1;
        let totalPages = 1;
        do {
          const body = GetOnBoardPageSchema.parse(await fetchJson(pageUrl(category, page)));
          totalPages = body.meta.total_pages;
          log(`  getonboard ${sector}: ${category} ${page}/${totalPages}`);
          yield body.data;
          page++;
          await sleep(500);
        } while (page <= totalPages);
      }
    },
    toJobInput(raw) {
      const parsed = parseRawJob(raw);
      return parsed === null ? null : toJobInput(parsed, sector);
    },
  };
}

/** Adaptador de Get on Board para el sector IT. */
export const getOnBoardAdapter = createGetOnBoardAdapter(GETONBOARD_CATEGORIES, "it");

/** Adaptador de Get on Board para Administración: no usa el filtro que descarta roles no técnicos. */
export const getOnBoardAdminAdapter = createGetOnBoardAdapter(GETONBOARD_ADMIN_CATEGORIES, "admin");
