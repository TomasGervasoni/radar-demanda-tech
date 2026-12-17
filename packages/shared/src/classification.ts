import { z } from "zod";
import { JobTypeSchema, SenioritySchema, WorkModeSchema } from "./job.ts";

/**
 * Contrato entre el clasificador (Python) y la API (Node).
 * El clasificador valida con Pydantic y la API vuelve a validar con este esquema:
 * una respuesta de la IA que no cumple nunca llega a la base (HU-02).
 */

export const PROFILES = [
  "backend", "frontend", "fullstack", "mobile", "data", "devops", "qa", "ml_ai", "security", "fde", "other",
] as const;
export const ProfileSchema = z.enum(PROFILES);
export type Profile = z.infer<typeof ProfileSchema>;

/**
 * Perfiles del sector Administración: los puestos administrativos y de negocio.
 * Son un catálogo aparte del de IT: cada sector tiene sus propios roles.
 */
export const ADMIN_PROFILES = [
  "administracion", "contabilidad", "finanzas", "rrhh", "operaciones", "ventas",
] as const;
export const AdminProfileSchema = z.enum(ADMIN_PROFILES);
export type AdminProfile = z.infer<typeof AdminProfileSchema>;

/** Perfil de cualquier sector (IT o Administración). */
export const SectorProfileSchema = z.union([ProfileSchema, AdminProfileSchema]);
export type SectorProfile = z.infer<typeof SectorProfileSchema>;

/** Los cuatro tipos de competencia (RN-23). */
export const CompetencyTypeSchema = z.enum(["technology", "soft_skill", "certification", "evidence"]);
export type CompetencyType = z.infer<typeof CompetencyTypeSchema>;

/** RN-01: indispensable o deseable. */
export const RequirementKindSchema = z.enum(["required", "nice_to_have"]);
export type RequirementKind = z.infer<typeof RequirementKindSchema>;

/** RN-02: un requisito es un grupo de una o más alternativas ("React o Vue"). */
export const RequirementSchema = z.object({
  kind: RequirementKindSchema,
  options: z
    .array(z.object({ name: z.string().trim().min(1).max(40), type: CompetencyTypeSchema }))
    .min(1)
    .max(6),
});
export type Requirement = z.infer<typeof RequirementSchema>;

export const ClassificationSchema = z.object({
  profile: ProfileSchema,
  seniority: SenioritySchema.nullable(),
  workMode: WorkModeSchema.nullable(),
  jobType: JobTypeSchema,
  countries: z.array(z.string().trim().min(1)).max(30),
  requirements: z.array(RequirementSchema).max(20),
});
export type Classification = z.infer<typeof ClassificationSchema>;

export const AiProviderSchema = z.enum(["ollama", "gemini", "rules"]);
export type AiProvider = z.infer<typeof AiProviderSchema>;

export const ClassifyResponseSchema = z.object({
  provider: AiProviderSchema,
  classification: ClassificationSchema,
  /** Segunda opinión del modelo propio de ML (scikit-learn); null si todavía no está entrenado. */
  mlOpinion: z.object({ profile: z.string(), confidence: z.number(), isItProbability: z.number() }).nullish(),
});
export type ClassifyResponse = z.infer<typeof ClassifyResponseSchema>;
