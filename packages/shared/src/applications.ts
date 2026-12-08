import { z } from "zod";
import type { FeedItem } from "./user.ts";

/**
 * Postulaciones con cualquier IA, sin APIs ni credenciales: la app arma un prompt con las ofertas, el usuario lo
 * pega en su chat de IA, y la IA devuelve un JSON que se pega de vuelta para actualizar el estado de cada oferta.
 */
export const ApplyStatusSchema = z.enum(["applied", "discarded", "pending"]);
export type ApplyStatus = z.infer<typeof ApplyStatusSchema>;

export const ApplyResultSchema = z.object({
  id: z.number().int().positive(),
  status: ApplyStatusSchema,
  note: z.string().trim().max(300).optional(),
});
export type ApplyResult = z.infer<typeof ApplyResultSchema>;

export const ApplyResultsSchema = z.object({ results: z.array(ApplyResultSchema).min(1).max(200) });
export type ApplyResults = z.infer<typeof ApplyResultsSchema>;

export const ApplyOutcomeSchema = z.object({
  applied: z.number().int(),
  discarded: z.number().int(),
  skipped: z.number().int(),
  unknown: z.array(z.number().int()),
});
export type ApplyOutcome = z.infer<typeof ApplyOutcomeSchema>;

export const APPLY_STATUS_LABEL: Record<ApplyStatus, string> = {
  applied: "Postulado",
  discarded: "Descartada",
  pending: "Pendiente (sin cambios)",
};

/** Ofertas para copiar a la IA: solo las compatibles al 100% que todavía no marcó como postuladas. */
export function offersToApply(items: readonly FeedItem[]): FeedItem[] {
  return items.filter((i) => i.coverage === 100 && i.tracking !== "applied");
}

/** Prompt para pegar en un chat de IA junto con la lista de ofertas. */
export function buildApplyPrompt(items: readonly FeedItem[]): string {
  const offers = items.map((i) => ({
    id: i.job.id,
    title: i.job.title,
    company: i.job.company,
    source: i.job.source.name,
    url: i.job.originalUrl,
    coverage: i.coverage,
    missing: i.missing,
  }));
  return [
    "Sos mi asistente de búsqueda laboral. Abajo hay ofertas de trabajo compatibles con mi perfil (JSON).",
    "Para cada oferta:",
    "1. Abrí el enlace (url) y verificá que siga publicada.",
    "2. Si está vigente: ayudame a postularme (optimizá mi CV y mi perfil en ese portal para esa oferta) y decime qué hiciste.",
    "3. Si ya no está publicada, no es viable o no pudiste postularte: marcala como descartada y explicá el motivo en una nota corta.",
    "",
    "Al terminar, devolveme SOLO un bloque JSON con este formato exacto (el id es el de cada oferta):",
    '{"results":[{"id":123,"status":"applied","note":"opcional, máx. 300 caracteres"}]}',
    'Valores de status: "applied" (me postulé), "discarded" (no viable o ya no publicada), "pending" (todavía no hice nada).',
    "",
    "OFERTAS:",
    JSON.stringify(offers, null, 2),
  ].join("\n");
}

/** Lee el JSON que devolvió la IA: tolera ```json ... ``` y texto alrededor; también acepta una lista suelta. */
export function parseApplyResults(text: string): { ok: true; data: ApplyResults } | { ok: false; error: string } {
  const open = text.search(/[[{]/);
  if (open === -1) return { ok: false, error: "No encontré un JSON en el texto pegado." };
  const close = Math.max(text.lastIndexOf("}"), text.lastIndexOf("]"));
  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(open, close + 1));
  } catch {
    return { ok: false, error: "El JSON está incompleto o mal escrito. Pedile a la IA que lo repita." };
  }
  const parsed = ApplyResultsSchema.safeParse(Array.isArray(raw) ? { results: raw } : raw);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    return { ok: false, error: `El JSON no tiene el formato esperado${issue === undefined ? "" : ` (${issue.path.join(".")}: ${issue.message})`}.` };
  }
  return { ok: true, data: parsed.data };
}
