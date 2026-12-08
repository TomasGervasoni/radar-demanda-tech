import { z } from "zod";

/**
 * Importación del perfil desde el CV SIN darle nada sensible a la app: el usuario copia un prompt, lo pega
 * junto con su CV en la IA que prefiera (ChatGPT, Gemini, Claude…) y carga acá el JSON que le devuelve.
 * El CV nunca pasa por nuestros servidores ni por una clave nuestra.
 */
export const CvImportInputSchema = z.object({
  names: z.array(z.string().trim().min(1).max(80)).max(120),
  /** true = solo ver qué se cargaría (vista previa), sin guardar nada. */
  preview: z.boolean().optional(),
});
export type CvImportInput = z.infer<typeof CvImportInputSchema>;

export const CvImportResultSchema = z.object({
  added: z.array(z.object({ id: z.number().int(), name: z.string() })),
  /** Nombres que no están en el catálogo aprobado: no se cargan (se pueden pedir al admin). */
  unknown: z.array(z.string()),
});
export type CvImportResult = z.infer<typeof CvImportResultSchema>;

const names = z.array(z.string().trim().min(1)).default([]);

/** Esquema fijo del JSON que devuelve la IA. */
export const CvJsonSchema = z.object({
  technologies: names,
  soft_skills: names,
  certifications: names,
  evidence: names,
  languages: z.array(z.object({ name: z.string().trim().min(1), level: z.string().trim().optional() })).default([]),
  education: z
    .array(
      z.object({
        type: z.string().trim().optional(),
        title: z.string().trim().min(1),
        status: z.string().trim().optional(),
      }),
    )
    .default([]),
});
export type CvJson = z.infer<typeof CvJsonSchema>;

export function buildCvPrompt(catalog: readonly string[]): string {
  return [
    "Leé mi CV adjunto y devolveme SOLO un JSON válido (sin texto antes ni después, sin comentarios) con EXACTAMENTE esta forma:",
    "",
    "{",
    '  "technologies": ["..."],',
    '  "soft_skills": ["..."],',
    '  "certifications": ["..."],',
    '  "evidence": ["..."],',
    '  "languages": [{ "name": "Inglés", "level": "básico | intermedio | avanzado | nativo" }],',
    '  "education": [{ "type": "grado | tecnica | curso", "title": "...", "status": "completo | en curso" }]',
    "}",
    "",
    "Reglas:",
    "- Incluí solo lo que el CV demuestre; no inventes nada.",
    "- En technologies, soft_skills, certifications y evidence usá EXACTAMENTE los nombres de la lista de abajo. Si algo del CV no está en la lista, omitilo.",
    '- "evidence" son cosas como: Portfolio, GitHub, Proyectos demostrables, N+ años de experiencia, Título universitario.',
    "- No incluyas mi nombre, email, teléfono, dirección ni mi nivel de seniority.",
    "",
    "Lista de nombres válidos:",
    catalog.join(", "),
  ].join("\n");
}

/** Lee lo que pegó el usuario: tolera ```json … ``` y texto alrededor. Los errores son mensajes claros en español. */
export function parseCvJson(text: string): CvJson {
  const start = text.indexOf("{");
  const end = text.lastIndexOf("}");
  if (start === -1 || end <= start) {
    throw new Error("No encontramos un JSON en lo que pegaste. Copiá la respuesta completa de la IA, que empieza con { y termina con }.");
  }
  let raw: unknown;
  try {
    raw = JSON.parse(text.slice(start, end + 1));
  } catch {
    throw new Error("El JSON está cortado o tiene un error de formato. Pedile a la IA que lo devuelva de nuevo, completo y sin comentarios.");
  }
  const parsed = CvJsonSchema.safeParse(raw);
  if (!parsed.success) {
    const where = parsed.error.issues[0]?.path.join(".") ?? "";
    throw new Error(`El JSON no tiene la forma esperada${where === "" ? "" : ` (revisá "${where}")`}. Usá el prompt de arriba tal cual.`);
  }
  return parsed.data;
}

/** Todo lo que se puede mapear al catálogo de competencias (sin repetidos). Educación e idioma-nivel no se guardan. */
export function cvNames(cv: CvJson): string[] {
  const all = [...cv.technologies, ...cv.soft_skills, ...cv.certifications, ...cv.evidence, ...cv.languages.map((l) => l.name)];
  return [...new Set(all.map((n) => n.trim()).filter((n) => n !== ""))].slice(0, 120);
}
