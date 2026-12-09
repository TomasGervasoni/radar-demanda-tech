import { z } from "zod";
import { CertificationSuggestionSchema, ShareItemSchema } from "./analytics.ts";

/** Un rol (perfil) del mercado: qué conocimientos lo definen y qué certificaciones sirven para entrar. */
export const MarketRoleSchema = z.object({
  slug: z.string(),
  name: z.string(),
  /** Ofertas de IT vigentes clasificadas en este rol. */
  sampleSize: z.number().int().nonnegative(),
  insufficientData: z.boolean(),
  /** Tecnologías más incluidas en las ofertas del rol (% sobre las ofertas del rol). */
  technologies: z.array(ShareItemSchema),
  /** Habilidades blandas más incluidas en el rol. */
  skills: z.array(ShareItemSchema),
  certifications: z.array(CertificationSuggestionSchema),
});
export type MarketRole = z.infer<typeof MarketRoleSchema>;

export const RolesReportSchema = z.object({ days: z.number().int(), roles: z.array(MarketRoleSchema) });
export type RolesReport = z.infer<typeof RolesReportSchema>;

/** Qué tan bien encaja el usuario en un rol. */
export const RoleFitSchema = z.object({
  slug: z.string(),
  name: z.string(),
  /** 0..1: peso de lo que el usuario ya tiene sobre el peso de lo que define al rol. */
  coverage: z.number().min(0).max(1),
  have: z.array(z.string()),
  missing: z.array(z.string()),
  /** true si ya tiene el núcleo del rol (lo indispensable en ≥ 50% de sus ofertas, lo que filtra un ATS): alcanza para postularse. */
  coreMet: z.boolean().default(false),
  /** Ofertas vigentes de este rol que el usuario cumple al 100% de lo indispensable. */
  compatibleJobs: z.number().int().nonnegative().default(0),
  certifications: z.array(CertificationSuggestionSchema),
});
export type RoleFit = z.infer<typeof RoleFitSchema>;

export const RoleFitReportSchema = z.object({ hasCompetencies: z.boolean(), fits: z.array(RoleFitSchema) });
export type RoleFitReport = z.infer<typeof RoleFitReportSchema>;

/** Qué tan listo está el usuario para postularse a un rol; conserva tres estados por compatibilidad. */
export type RoleReadiness = "ready" | "almost" | "not-yet";

export function roleReadiness(fit: { coreMet: boolean; coverage: number; compatibleJobs?: number }): RoleReadiness {
  if (fit.coreMet || (fit.compatibleJobs ?? 0) > 0) return "ready";
  if (fit.coverage >= 0.6) return "almost";
  return "not-yet";
}

/** Texto bajo cada rol; si ya cumple ofertas reales al 100%, lo dice. */
export function roleReadinessText(fit: { coreMet: boolean; coverage: number; compatibleJobs?: number }): string {
  const base = ROLE_READINESS_TEXT[roleReadiness(fit)];
  const n = fit.compatibleJobs ?? 0;
  return n > 0 ? `${base} · ${n} ${n === 1 ? "oferta" : "ofertas"} al 100%` : base;
}

export const ROLE_READINESS_TEXT: Record<RoleReadiness, string> = {
  ready: "✓ Listo para postularte ",
  almost: "Todavía no: te faltan requisitos indispensables",
  "not-yet": "Todavía no: te faltan requisitos indispensables",
};
