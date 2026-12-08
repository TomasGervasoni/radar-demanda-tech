import { z } from "zod";

/** Estado del entorno de desarrollo y consumo de las IAs, para el panel de supervisión. */
export const StatusCheckSchema = z.object({
  name: z.string(),
  ok: z.boolean(),
  detail: z.string(),
});
export type StatusCheck = z.infer<typeof StatusCheckSchema>;

export const AiUsageSchema = z.object({
  tool: z.enum(["gemini", "codex"]),
  tasksToday: z.number().int().nonnegative(),
  tokensToday: z.number().int().nonnegative(),
  // Solo se muestra si se configuró (variables de entorno): no inventamos límites.
  limitTasks: z.number().int().positive().nullable(),
});
export type AiUsage = z.infer<typeof AiUsageSchema>;

export const StatusSchema = z.object({
  checkedAt: z.string(),
  services: z.array(StatusCheckSchema),
  jobs: z.object({
    total: z.number().int(),
    classified: z.number().int(),
    pending: z.number().int(),
    needsReview: z.number().int(),
    classifiedLastHour: z.number().int(),
  }),
  ollama: z.object({ model: z.string().nullable(), vramMb: z.number().nullable() }),
  usage: z.array(AiUsageSchema),
  claudeUsageUrl: z.string(),
});
export type Status = z.infer<typeof StatusSchema>;

/** Auditoría de datos: qué entra, qué se descarta y en base a qué se calculan los porcentajes. */
export const DataAuditSchema = z.object({
  checkedAt: z.string(),
  days: z.number().int(),
  /** Cuántas ofertas hay por fuente y en qué estado. */
  bySource: z.array(z.object({
    source: z.string(), total: z.number().int(), active: z.number().int(), closed: z.number().int(),
    classified: z.number().int(), pending: z.number().int(), needsReview: z.number().int(),
  })),
  /** Embudo: de todas las ofertas guardadas a las que entran en el cálculo. */
  funnel: z.object({
    total: z.number().int(),
    closed: z.number().int(),
    emptyOrShort: z.number().int(),
    badlyWritten: z.number().int(),
    duplicates: z.number().int(),
    pending: z.number().int(),
    needsReview: z.number().int(),
    classified: z.number().int(),
    excludedNonIt: z.number().int(),
    inCalculation: z.number().int(),
  }),
  /** Denominador de todos los porcentajes: ofertas IT clasificadas de los últimos `days` días. */
  denominator: z.number().int(),
  top: z.array(z.object({
    name: z.string(), type: z.string(),
    mentioned: z.number().int(), required: z.number().int(),
    /** Validación independiente: cuántas descripciones nombran la palabra (solo tecnologías). */
    textMentions: z.number().int().nullable(),
  })),
  /** Modelo propio de ML: métricas de evaluación (null si el clasificador no está o no se entrenó). */
  ml: z.object({
    trainedAt: z.string(),
    dataset: z.number().int(),
    models: z.array(z.object({
      name: z.string(), train: z.number().int(), test: z.number().int(),
      accuracy: z.number(), baselineAccuracy: z.number(), macroF1: z.number(),
      classes: z.record(z.string(), z.object({ precision: z.number(), recall: z.number(), "f1-score": z.number(), support: z.number() })),
    })),
  }).nullable(),
  sample: z.object({
    raw: z.record(z.string(), z.unknown()),
    classified: z.object({ profile: z.string(), requirements: z.array(z.object({ kind: z.string(), options: z.array(z.string()) })) }),
  }).nullable(),
});
export type DataAudit = z.infer<typeof DataAuditSchema>;
