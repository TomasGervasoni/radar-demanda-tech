import { z } from "zod";

/**
 * Análisis de CV con la clave de Gemini del PROPIO usuario. El PDF viaja directo del dispositivo a
 * Google con su clave: nuestro servidor nunca ve el CV ni la clave, solo recibe los nombres de
 * competencias ya extraídos para cargarlos en su perfil.
 */
export const CvImportInputSchema = z.object({ names: z.array(z.string().trim().min(1).max(80)).max(80) });
export type CvImportInput = z.infer<typeof CvImportInputSchema>;

export const CvImportResultSchema = z.object({
  added: z.array(z.object({ id: z.number().int(), name: z.string() })),
  /** Nombres que no están en el catálogo aprobado: no se cargan (se pueden pedir al admin). */
  unknown: z.array(z.string()),
});
export type CvImportResult = z.infer<typeof CvImportResultSchema>;

/** Modelos a probar en orden: si uno está saturado (503) o sin cuota (429), pasa al siguiente. */
export const CV_GEMINI_MODELS = ["gemini-3.6-flash", "gemini-3.5-flash", "gemini-3.5-flash-lite"] as const;

export function buildCvPrompt(catalog: readonly string[]): string {
  return [
    "Leé el CV adjunto y devolvé SOLO un JSON con la forma {\"competencies\": [\"nombre\", ...]}.",
    "Incluí únicamente competencias que el CV demuestre (tecnologías, herramientas, habilidades blandas, certificaciones).",
    "Usá EXACTAMENTE los nombres de esta lista y no inventes otros:",
    catalog.join(", "),
    "No incluyas el nivel de seniority ni datos personales.",
  ].join("\n");
}

/** Extrae los nombres de la respuesta de Gemini. Tolera texto alrededor del JSON; descarta lo inválido. */
export function parseCvResponse(text: string): string[] {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) throw new Error("La IA no devolvió un resultado legible. Probá de nuevo.");
  const parsed = z.object({ competencies: z.array(z.string()) }).safeParse(JSON.parse(text.slice(start, end + 1)));
  if (!parsed.success) throw new Error("La IA devolvió un formato inesperado. Probá de nuevo.");
  return [...new Set(parsed.data.competencies.map((n) => n.trim()).filter((n) => n !== ""))].slice(0, 80);
}

export class CvAnalysisError extends Error {}

/** Llama a Gemini con el PDF en base64. `fetchFn` se inyecta para poder testear sin red. */
export async function analyzeCvWithGemini(args: {
  apiKey: string;
  pdfBase64: string;
  catalog: readonly string[];
  fetchFn?: typeof fetch;
}): Promise<string[]> {
  const doFetch = args.fetchFn ?? fetch;
  let lastStatus = 0;
  for (const model of CV_GEMINI_MODELS) {
    const response = await doFetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-goog-api-key": args.apiKey },
      body: JSON.stringify({
        contents: [{ parts: [{ inline_data: { mime_type: "application/pdf", data: args.pdfBase64 } }, { text: buildCvPrompt(args.catalog) }] }],
        generationConfig: { responseMimeType: "application/json", temperature: 0 },
      }),
    });
    if (response.ok) {
      const json: unknown = await response.json();
      const text = z
        .object({ candidates: z.array(z.object({ content: z.object({ parts: z.array(z.object({ text: z.string().optional() })) }) })).min(1) })
        .safeParse(json);
      if (!text.success) throw new CvAnalysisError("Gemini respondió algo inesperado.");
      return parseCvResponse(text.data.candidates[0]?.content.parts.map((p) => p.text ?? "").join("") ?? "");
    }
    lastStatus = response.status;
    if (response.status === 400 || response.status === 401 || response.status === 403) {
      throw new CvAnalysisError("Gemini rechazó la clave. Revisá que esté bien copiada y activa.");
    }
    // 429 (sin cuota), 503 (saturado) o 404 (modelo no disponible): se prueba el siguiente modelo.
  }
  throw new CvAnalysisError(`Gemini no está disponible ahora (código ${lastStatus}). Probá en unos minutos.`);
}
