// Borrador generado por Ollama (qwen2.5-coder:7b), revisado y corregido por Claude.
import { z } from "zod";
import type { JobInput } from "@radar/shared";
import { htmlToText } from "../html.ts";
import { fetchJson, sleep } from "../source-adapter.ts";
import type { SourceAdapter } from "../source-adapter.ts";

/**
 * Importador de Hacker News (https://hacker-news.firebaseio.com/v0).
 * Licencia MIT, sin restricciones publicadas. Cada comentario de primer nivel del hilo
 * mensual "Ask HN: Who is hiring?" es una oferta.
 */
export const HN_API = "https://hacker-news.firebaseio.com/v0";

const RawJobSchema = z.object({
  id: z.number().int().positive(),
  by: z.string().nullish(),
  text: z.string().nullish(),
  time: z.number().int().positive(),
  deleted: z.boolean().optional(),
  dead: z.boolean().optional(),
});
type RawJob = z.infer<typeof RawJobSchema>;

const UserSchema = z.object({ submitted: z.array(z.number()) });
const StorySchema = z.object({ title: z.string().nullish(), kids: z.array(z.number()).nullish() });
const BATCH_SIZE = 20;

export const parseRawJob = (raw: unknown): RawJob | null => {
  const result = RawJobSchema.safeParse(raw);
  return result.success ? result.data : null;
};

export const toJobInput = (raw: RawJob): JobInput | null => {
  if (raw.deleted === true || raw.dead === true || !raw.text) return null;

  // La primera línea (antes del primer <p>) sigue el formato "Empresa | Puesto | Lugar | REMOTE".
  const firstLine = htmlToText(raw.text.split("<p>")[0] ?? "");
  if (!firstLine.includes("|")) return null; // no respeta el formato: no es una oferta
  const company = firstLine.split("|")[0]?.trim() ?? "";
  const text = htmlToText(raw.text);
  const lower = text.toLowerCase();

  return {
    source: "hn",
    externalId: String(raw.id),
    title: firstLine.slice(0, 200),
    description: text,
    originalUrl: `https://news.ycombinator.com/item?id=${raw.id}`,
    company: company === "" ? null : company,
    countries: [], // texto libre: lo extrae la clasificación con IA (etapa 3)
    workMode: /remote/.test(lower) ? "remote" : null,
    jobType: lower.includes("contract") || lower.includes("freelance") ? "freelance" : "employment",
    seniority: null,
    salaryMin: null,
    salaryMax: null,
    currency: null,
    salaryPeriod: null,
    publishedAt: new Date(raw.time * 1000),
    sector: "it",
  };
};

/** Busca el hilo más reciente de "Who is hiring" entre las últimas publicaciones de whoishiring. */
async function findLatestThread(): Promise<number[]> {
  const user = UserSchema.parse(await fetchJson(`${HN_API}/user/whoishiring.json`));
  for (const id of user.submitted.slice(0, 6)) {
    const story = StorySchema.parse(await fetchJson(`${HN_API}/item/${id}.json`));
    if (story.title?.startsWith("Ask HN: Who is hiring?") === true) return story.kids ?? [];
  }
  throw new Error("No se encontró el hilo de Who is hiring entre las últimas 6 publicaciones");
}

export const hnAdapter: SourceAdapter = {
  slug: "hn",
  sector: "it",
  async *fetchPages(log) {
    const kids = await findLatestThread();
    for (let i = 0; i < kids.length; i += BATCH_SIZE) {
      const batch = kids.slice(i, i + BATCH_SIZE);
      const items = await Promise.all(batch.map((id) => fetchJson(`${HN_API}/item/${id}.json`)));
      log(`  hn: ${Math.min(i + BATCH_SIZE, kids.length)} de ${kids.length} comentarios`);
      yield items;
      await sleep(200);
    }
  },
  toJobInput(raw) {
    const parsed = parseRawJob(raw);
    return parsed === null ? null : toJobInput(parsed);
  },
};
