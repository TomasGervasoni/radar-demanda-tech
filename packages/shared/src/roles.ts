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
  certifications: z.array(CertificationSuggestionSchema),
});
export type RoleFit = z.infer<typeof RoleFitSchema>;

export const RoleFitReportSchema = z.object({ hasCompetencies: z.boolean(), fits: z.array(RoleFitSchema) });
export type RoleFitReport = z.infer<typeof RoleFitReportSchema>;

/** Qué tan listo está el usuario para postularse a un rol: núcleo completo = listo; si no, según la cobertura (60%). */
export type RoleReadiness = "ready" | "almost" | "not-yet";

export function roleReadiness(fit: { coreMet: boolean; coverage: number }): RoleReadiness {
  if (fit.coreMet) return "ready";
  if (fit.coverage >= 0.6) return "almost";
  return "not-yet";
}

export const ROLE_READINESS_TEXT: Record<RoleReadiness, string> = {
  ready: "✓ Listo para postularte (100% del núcleo)",
  almost: "Casi listo",
  "not-yet": "Todavía te falta base",
};
