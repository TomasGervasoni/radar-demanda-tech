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
