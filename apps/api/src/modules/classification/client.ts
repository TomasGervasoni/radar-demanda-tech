import { ClassifyResponseSchema } from "@radar/shared";
import type { ClassifyResponse } from "@radar/shared";

/**
 * Cliente HTTP del clasificador en Python. La respuesta se vuelve a validar con el
 * esquema compartido: lo que no cumple nunca llega a la base (HU-02).
 */
export async function classifyJob(baseUrl: string, title: string, description: string): Promise<ClassifyResponse> {
  const response = await fetch(`${baseUrl}/classify`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ title, description }),
    signal: AbortSignal.timeout(5 * 60_000), // Ollama + reintento + Gemini
  });
  if (!response.ok) throw new Error(`Clasificador respondió HTTP ${response.status}: ${await response.text()}`);
  return ClassifyResponseSchema.parse(await response.json());
}
