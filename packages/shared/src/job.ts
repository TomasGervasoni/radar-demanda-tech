import { z } from "zod";
import { SectorSchema } from "./sector.ts";

/**
 * Esquemas de una oferta de trabajo, compartidos por la API, la web y la app.
 *
 * Cada esquema de Zod cumple dos funciones a la vez:
 * - valida datos en tiempo de ejecución (un JSON que llega de afuera), y
 * - genera el tipo de TypeScript con `z.infer`, para que el editor avise antes.
 */

/** Fuentes de ofertas habilitadas (ver requerimientos, "Fuentes de datos"). */
export const SOURCE_SLUGS = ["getonboard", "himalayas", "remotive", "hn"] as const;
export const SourceSlugSchema = z.enum(SOURCE_SLUGS);
export type SourceSlug = z.infer<typeof SourceSlugSchema>;

export const SenioritySchema = z.enum([
  "no_experience",
  "junior",
  "semi_senior",
  "senior",
  "expert",
]);
export type Seniority = z.infer<typeof SenioritySchema>;

/** Dónde se trabaja. */
export const WorkModeSchema = z.enum(["remote", "hybrid", "on_site"]);
export type WorkMode = z.infer<typeof WorkModeSchema>;

/** Empleo y freelance van separados en todos los rankings (RN-13). */
export const JobTypeSchema = z.enum(["employment", "freelance"]);
export type JobType = z.infer<typeof JobTypeSchema>;

export const SalaryPeriodSchema = z.enum(["hour", "month", "year"]);
export type SalaryPeriod = z.infer<typeof SalaryPeriodSchema>;

/**
 * Oferta normalizada tal como la entrega un importador, lista para guardar.
 * Todas las fuentes se convierten a esta misma forma.
 */
export const JobInputSchema = z
  .object({
    source: SourceSlugSchema,
    externalId: z.string().min(1),
    title: z.string().min(1),
    description: z.string(),
    originalUrl: z.url(),
    company: z.string().min(1).nullable(),
    countries: z.array(z.string().min(1)),
    workMode: WorkModeSchema.nullable(),
    jobType: JobTypeSchema,
    seniority: SenioritySchema.nullable(),
    salaryMin: z.number().nonnegative().nullable(),
    salaryMax: z.number().nonnegative().nullable(),
    currency: z.string().length(3).nullable(),
    salaryPeriod: SalaryPeriodSchema.nullable(),
    publishedAt: z.date(),
    /** Sector laboral de la oferta: por defecto IT (las cuentas y ofertas viejas siguen siendo de IT). */
    sector: SectorSchema.default("it"),
  })
  .refine(
    (job) =>
      job.salaryMin === null || job.salaryMax === null || job.salaryMin <= job.salaryMax,
    { message: "salaryMin no puede ser mayor que salaryMax", path: ["salaryMin"] },
  );
export type JobInput = z.infer<typeof JobInputSchema>;

/**
 * Oferta como la devuelve la API pública. Siempre lleva su fuente y el enlace
 * original, porque toda oferta mostrada debe tener atribución (RN-18).
 */
export const JobListItemSchema = z.object({
  id: z.number().int().positive(),
  title: z.string(),
  company: z.string().nullable(),
  source: z.object({ slug: SourceSlugSchema, name: z.string() }),
  originalUrl: z.url(),
  countries: z.array(z.string()),
  workMode: WorkModeSchema.nullable(),
  jobType: JobTypeSchema,
  seniority: SenioritySchema.nullable(),
  salaryMin: z.number().nullable(),
  salaryMax: z.number().nullable(),
  currency: z.string().nullable(),
  salaryPeriod: SalaryPeriodSchema.nullable(),
  publishedAt: z.iso.datetime(),
});
export type JobListItem = z.infer<typeof JobListItemSchema>;
