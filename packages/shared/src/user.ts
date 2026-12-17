import { z } from "zod";
import { CompetencyRefSchema } from "./analytics.ts";
import { JobListItemSchema, SenioritySchema, WorkModeSchema } from "./job.ts";

/** Sectores aislados de la plataforma. */
export const SectorSchema = z.enum(["it", "admin"]);
export type Sector = z.infer<typeof SectorSchema>;

/** Registro e inicio de sesión (HU-06). bcrypt usa como máximo 72 bytes. */
export const CredentialsSchema = z.object({
  email: z.email("Ingresá un email válido").trim().toLowerCase().max(254),
  password: z.string().min(8, "La contraseña necesita al menos 8 caracteres").max(72),
  sector: SectorSchema,
});
export type Credentials = z.infer<typeof CredentialsSchema>;

export const RoleSchema = z.enum(["user", "admin"]);

export const PreferencesSchema = z.object({
  seniority: SenioritySchema.nullable(),
  workModes: z.array(WorkModeSchema).max(3),
  countries: z.array(z.string().trim().min(2).max(60)).max(20),
});
export type Preferences = z.infer<typeof PreferencesSchema>;

/** Lo que la API devuelve de un usuario: nunca el hash de la contraseña. */
export const MeSchema = PreferencesSchema.extend({
  id: z.number().int(),
  email: z.string(),
  role: RoleSchema,
  sector: SectorSchema,
});
export type Me = z.infer<typeof MeSchema>;

/** RN-25: certificaciones y proyectos llevan enlace (credencial o repositorio). */
export const UserCompetencyInputSchema = z.object({
  competencyId: z.number().int().positive(),
  evidenceUrl: z.url().nullable(),
});
export const UserCompetenciesInputSchema = z.array(UserCompetencyInputSchema).max(200);
export type UserCompetencyInput = z.infer<typeof UserCompetencyInputSchema>;

export const UserCompetencySchema = z.object({
  competency: CompetencyRefSchema,
  evidenceUrl: z.string().nullable(),
});
export type UserCompetency = z.infer<typeof UserCompetencySchema>;

/** RN-10 / RN-11: oferta con su cobertura y lo que falta. */
export const FeedItemSchema = z.object({
  job: JobListItemSchema,
  coverage: z.number().int().min(0).max(100),
  missing: z.array(z.string()),
  bonus: z.array(z.string()),
  /** Requisitos que el % NO compara y que la oferta menciona (experiencia, idioma, título...): leerlos en la oferta. */
  /** La oferta exige inglés como requisito indispensable (sin importar en qué idioma esté escrita). */
  requiresEnglish: z.boolean().default(false),
  /** Años de experiencia que pide la oferta, si los menciona (detección por texto). */
  yearsAsked: z.number().int().nullable().default(null),
  notCompared: z.array(z.string()).default([]),
  tracking: z.enum(["favorite", "applied", "interview", "discarded"]).nullable(),
  trackingNote: z.string().nullable().default(null),
});
export type FeedItem = z.infer<typeof FeedItemSchema>;

export const FeedSchema = z.object({
  hasCompetencies: z.boolean(),
  compatible: z.number().int(),
  almost: z.number().int(),
  items: z.array(FeedItemSchema),
});
export type Feed = z.infer<typeof FeedSchema>;

/** RN-20 / RN-21: avance hacia el Perfil comodín y plan ordenado por ofertas que desbloquea. */
export const PlanStepSchema = z.object({
  competency: CompetencyRefSchema,
  unlocksJobs: z.number().int().nonnegative(),
  avgSalaryUsd: z.number().nullable(),
  cost: z.enum(["free", "paid", "unknown"]).nullable(),
});
export type PlanStep = z.infer<typeof PlanStepSchema>;

export const ProgressSchema = z.object({
  sampleSize: z.number().int(),
  insufficientData: z.boolean(),
  total: z.number().int(),
  have: z.array(CompetencyRefSchema),
  missing: z.array(CompetencyRefSchema),
  percent: z.number().int().min(0).max(100),
  plan: z.array(PlanStepSchema),
  nextToLearn: z.array(PlanStepSchema),
});
export type Progress = z.infer<typeof ProgressSchema>;

export const TrackingStatusSchema = z.enum(["favorite", "applied", "interview", "discarded"]);
export type TrackingStatus = z.infer<typeof TrackingStatusSchema>;
