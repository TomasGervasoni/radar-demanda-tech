import { z } from "zod";

/** RAG sobre las ofertas guardadas: una pregunta en lenguaje natural y una respuesta con las ofertas que la sustentan. */
export const AskInputSchema = z.object({ question: z.string().trim().min(3).max(300) });
export type AskInput = z.infer<typeof AskInputSchema>;

export const AskSourceSchema = z.object({
  id: z.number().int(),
  title: z.string(),
  company: z.string().nullable(),
  source: z.string(),
  url: z.string(),
});
export type AskSource = z.infer<typeof AskSourceSchema>;

export const AskResultSchema = z.object({
  answer: z.string(),
  sources: z.array(AskSourceSchema),
  /** true si la respuesta la redactó un LLM; false si es el resumen sin IA (no hay clave o falló el LLM). */
  usedLlm: z.boolean(),
});
export type AskResult = z.infer<typeof AskResultSchema>;
