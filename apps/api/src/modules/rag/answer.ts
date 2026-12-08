import type { AskResult } from "@radar/shared";
import type { JobHit } from "./search.ts";

/** Prepara las ofertas y la pregunta para el asistente de búsqueda laboral. */
export function buildPrompt(question: string, jobs: readonly JobHit[]): string {
  const listings = jobs.map((job, index) =>
    `[${index + 1}] ${job.title} — ${job.company ?? "empresa no indicada"} (${job.source}): ${job.snippet}`,
  );

  return [
    "Sos un asistente de búsqueda laboral. Respondé SOLO con lo que dicen las ofertas numeradas.",
    "Citá las ofertas usando su número entre corchetes, por ejemplo [1] o [2].",
    "Si las ofertas no alcanzan para responder, decilo claramente.",
    "Respondé en un máximo de 150 palabras. No inventes información.",
    "Ofertas:",
    ...listings,
    `Pregunta: ${question}`,
  ].join("\n");
}

/** Resume las ofertas encontradas sin recurrir a un modelo de IA. */
export function extractiveAnswer(jobs: readonly JobHit[]): string {
  if (jobs.length === 0) {
    return "No encontré ofertas guardadas que coincidan con tu pregunta.";
  }

  const lines = jobs.map(
    (job) => `- ${job.title} — ${job.company ?? "empresa no indicada"} (${job.source})`,
  );
  return [`Encontré ${jobs.length} ofertas relacionadas (resumen sin IA):`, ...lines].join("\n");
}

export type FetchLike = (
  url: string,
  init: { method: string; headers: Record<string, string>; body: string },
) => Promise<{ ok: boolean; json(): Promise<unknown> }>;

function extractText(value: unknown): string | undefined {
  if (typeof value !== "object" || value === null || !("candidates" in value)) return undefined;
  const candidates = value.candidates;
  if (!Array.isArray(candidates)) return undefined;
  const candidate = candidates[0];
  if (typeof candidate !== "object" || candidate === null || !("content" in candidate)) return undefined;
  const content = candidate.content;
  if (typeof content !== "object" || content === null || !("parts" in content)) return undefined;
  const parts = content.parts;
  if (!Array.isArray(parts)) return undefined;
  const part = parts[0];
  if (typeof part !== "object" || part === null || !("text" in part)) return undefined;
  return typeof part.text === "string" ? part.text : undefined;
}

/** Responde con Gemini cuando está configurado y usa un resumen si falla. */
export async function answerQuestion(
  question: string,
  jobs: readonly JobHit[],
  options: { apiKey?: string | undefined; model?: string; fetchFn?: FetchLike },
): Promise<AskResult> {
  const sources = jobs.map(({ id, title, company, source, url }) => ({
    id,
    title,
    company,
    source,
    url,
  }));
  const fallback = (): AskResult => ({ answer: extractiveAnswer(jobs), sources, usedLlm: false });

  if (jobs.length === 0 || !options.apiKey) return fallback();

  const fetchFn: FetchLike = options.fetchFn ?? (async (url, init) => {
    const response = await fetch(url, init);
    return { ok: response.ok, json: () => response.json() };
  });
  const model = options.model ?? "gemini-2.5-flash";

  try {
    const response = await fetchFn(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}/generateContent`,
      {
        method: "POST",
        headers: {
          "x-goog-api-key": options.apiKey,
          "content-type": "application/json",
        },
        body: JSON.stringify({ contents: [{ parts: [{ text: buildPrompt(question, jobs) }] }] }),
      },
    );
    if (!response.ok) return fallback();

    const text = extractText(await response.json());
    if (text === undefined || text.trim().length === 0) return fallback();
    return { answer: text.trim(), sources, usedLlm: true };
  } catch {
    return fallback();
  }
}
