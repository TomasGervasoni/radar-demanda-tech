import { z } from "zod";
import { CompetencyTypeSchema, SectorProfileSchema } from "./classification.ts";
import { JobTypeSchema, SourceSlugSchema, WorkModeSchema } from "./job.ts";

/** Umbrales de las reglas de negocio (configurables). */
export const THRESHOLDS = {
  /** RN-19: el Perfil comodín toma lo indispensable en MÁS de este porcentaje de ofertas. */
  wildcard: 0.5,
  /** RN-06: una especialización aparece en al menos este porcentaje. */
  specialization: 0.05,
  /** RN-09: con menos ofertas no se muestra un porcentaje. */
  minSample: 30,
  /** RN-19: período del Perfil comodín. */
  wildcardDays: 90,
} as const;

/** Filtros comunes del panel público. El perfil puede ser de IT o de Administración: el sector lo decide la sesión. */
export const StatsFilterSchema = z.object({
  profile: SectorProfileSchema.optional(),
  country: z.string().trim().min(2).max(60).optional(),
  jobType: JobTypeSchema.optional(),
  workMode: WorkModeSchema.optional(),
  /** Nivel: "senior" incluye también las ofertas marcadas "expert". */
  seniority: z.enum(["junior", "semi_senior", "senior"]).optional(),
  days: z.coerce.number().int().min(7).max(3650).default(THRESHOLDS.wildcardDays),
});
export type StatsFilter = z.infer<typeof StatsFilterSchema>;

export const CompetencyRefSchema = z.object({
  id: z.number().int(),
  name: z.string(),
  type: CompetencyTypeSchema,
});

export const ShareItemSchema = z.object({
  competency: CompetencyRefSchema,
  /** Ofertas que incluyen la competencia en cualquier parte (indispensable o deseable). */
  jobs: z.number().int().nonnegative(),
  /** jobs ÷ ofertas IT clasificadas del período. Cada competencia es independiente: no suman 100%. */
  share: z.number().min(0).max(1),
  /** De esas ofertas, cuántas la piden como indispensable. */
  requiredJobs: z.number().int().nonnegative().optional(),
});
export type ShareItem = z.infer<typeof ShareItemSchema>;

/** Una certificación recomendada y el cálculo que la justifica. */
export const CertificationSuggestionSchema = z.object({
  name: z.string(),
  provider: z.string(),
  cost: z.enum(["free", "paid", "unknown"]),
  /** Costo aproximado en USD del examen; solo orientativo. */
  costUsd: z.number().nullable(),
  url: z.string(),
  /** Puntaje: suma de (% indispensable + la mitad del % deseable) de las tecnologías que cubre. */
  score: z.number(),
  covers: z.array(z.object({ technology: z.string(), requiredShare: z.number(), niceShare: z.number() })),
});
export type CertificationSuggestion = z.infer<typeof CertificationSuggestionSchema>;

/** Respuesta del Perfil comodín (RF-18 pública). */
export const WildcardProfileSchema = z.object({
  sampleSize: z.number().int().nonnegative(),
  insufficientData: z.boolean(),
  days: z.number().int(),
  threshold: z.number(),
  /** Lo que supera el umbral: el Perfil comodín propiamente dicho (puede estar vacío). */
  items: z.array(ShareItemSchema),
  /** Las más pedidas aunque no lleguen al umbral, para tener siempre algo que mirar. */
  topItems: z.array(ShareItemSchema),
  topRequirements: z.array(ShareItemSchema.extend({
    group: z.enum(["technology", "concept"]),
    /** Nombres de competencias del catálogo que cubren este requisito. */
    coveredBy: z.array(z.string()).default([]),
  })).default([]),
  topRoles: z.array(z.object({
    slug: z.string(),
    name: z.string(),
    jobs: z.number().int().nonnegative(),
    share: z.number().min(0).max(1),
  })).default([]),
  /** Top propio de cada tipo (tecnologías, habilidades, certificaciones, evidencia): cada sección tiene sus lugares. */
  topByType: z.object({
    technology: z.array(ShareItemSchema),
    soft_skill: z.array(ShareItemSchema),
    certification: z.array(ShareItemSchema),
    evidence: z.array(ShareItemSchema),
  }),
  /** Dato (no opinión): cuánto piden las ofertas del filtro y cuál es el núcleo real. */
  expectations: z.object({
    /** Promedio de competencias indispensables por oferta. */
    avgRequired: z.number(),
    /** Promedio de competencias deseables por oferta. */
    avgNice: z.number(),
    /** Las 5 competencias más pedidas: lo que casi seguro se evalúa. */
    core: z.array(ShareItemSchema),
    /** Las más pedidas como deseables (no indispensables): lo que suma pero no descarta. */
    nice: z.array(ShareItemSchema),
    /** Certificaciones DEDUCIDAS (no salen de las ofertas): las que cubren lo más pedido. */
    certifications: z.array(CertificationSuggestionSchema),
  }),
});
export type WildcardProfile = z.infer<typeof WildcardProfileSchema>;

export const RankingItemSchema = ShareItemSchema.extend({
  requiredJobs: z.number().int().nonnegative(),
  avgSalaryUsd: z.number().nullable(),
  salarySample: z.number().int().nonnegative(),
});
export type RankingItem = z.infer<typeof RankingItemSchema>;

export const RankingSchema = z.object({
  sampleSize: z.number().int().nonnegative(),
  insufficientData: z.boolean(),
  days: z.number().int(),
  items: z.array(RankingItemSchema),
});
export type Ranking = z.infer<typeof RankingSchema>;

export const TrendPointSchema = z.object({
  month: z.string().regex(/^\d{4}-\d{2}$/),
  jobs: z.number().int().nonnegative(),
  totalJobs: z.number().int().nonnegative(),
  share: z.number().min(0).max(1),
});
export const TrendSchema = z.object({ competency: CompetencyRefSchema, points: z.array(TrendPointSchema) });
export type Trend = z.infer<typeof TrendSchema>;

/** Para la heurística de visibilidad: de dónde salen los datos y cuándo se actualizaron. */
export const DataStatusSchema = z.object({
  classifiedJobs: z.number().int(),
  pendingJobs: z.number().int(),
  sources: z.array(
    z.object({ slug: SourceSlugSchema, name: z.string(), lastImportAt: z.iso.datetime().nullable() }),
  ),
});
export type DataStatus = z.infer<typeof DataStatusSchema>;

/** Formación que piden las ofertas (árbol) y trayectos recomendados. Lo medido y lo interpretado van separados. */
const EducationNodeSchema = z.object({ id: z.string(), label: z.string(), jobs: z.number().int(), share: z.number() });
export const EducationReportSchema = z.object({
  sampleSize: z.number().int().nonnegative(),
  insufficientData: z.boolean(),
  tree: z.array(
    EducationNodeSchema.extend({
      type: z.enum(["grado", "tecnica", "curso"]),
      children: z.array(EducationNodeSchema),
    }),
  ),
  /** Ofertas que no mencionan ninguna formación. */
  noMention: z.object({ jobs: z.number().int(), share: z.number() }),
  combos: z.array(
    z.object({
      id: z.string(),
      type: z.enum(["grado", "tecnica", "curso"]),
      title: z.string(),
      education: z.string(),
      certification: z.string(),
      covers: z.array(z.string()),
      eduJobs: z.number().int(),
      certJobs: z.number().int(),
      bothJobs: z.number().int(),
      /** Dato: por qué (con números de las ofertas). */
      evidence: z.string(),
      /** Interpretación: por qué funciona la combinación (no es un dato medido). */
      rationale: z.string(),
    }),
  ),
  keys: z.object({
    /** Dato: tecnologías indispensables que se repiten en ofertas junior Y senior. */
    sharedBases: z.array(ShareItemSchema),
    /** Interpretación (no es un dato medido). */
    interpretation: z.array(z.string()),
  }),
});
export type EducationReport = z.infer<typeof EducationReportSchema>;
