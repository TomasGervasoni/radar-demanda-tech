import type pg from "pg";
import type { AdminProfile } from "@radar/shared";
import { profileIdBySlug } from "../catalog/repository.ts";
import type { TechMatcher } from "./enrich.ts";

/**
 * Clasificación liviana, sin LLM: el rol lo decide el modelo de ML propio y las tecnologías salen de buscar en el
 * texto las del catálogo aprobado. Para saber si algo es indispensable o deseable se mira en qué parte del aviso
 * aparece: después de "Requisitos" es indispensable; después de "Deseable / Nice to have" o sin sección, deseable
 * (salvo que esté en el título). Es menos fino que la IA pero corre gratis en GitHub Actions.
 */
export const REQUIRED_HEADER = /(requirements|requisitos|qualifications|must have|what you'?ll need|what we'?re looking for|you have|you bring|se requiere|buscamos)/i;
export const NICE_HEADER = /(nice to have|bonus|a plus|preferred|deseable|valorable|se valora|plus:)/i;

export type Kind = "required" | "nice_to_have";

export function kindForMention(text: string, index: number, title: string, matcher: TechMatcher): Kind {
  if (matcher.re.test(title)) return "required";
  const before = text.slice(0, index);
  const lastRequired = Math.max(before.search(new RegExp(REQUIRED_HEADER.source + "(?![\\s\\S]*" + REQUIRED_HEADER.source + ")", "i")), -1);
  const lastNice = Math.max(before.search(new RegExp(NICE_HEADER.source + "(?![\\s\\S]*" + NICE_HEADER.source + ")", "i")), -1);
  if (lastRequired === -1 && lastNice === -1) return "nice_to_have";
  return lastRequired > lastNice ? "required" : "nice_to_have";
}

export interface LightResult { kind: Kind; competencyId: number }

/** Regla simple por título: decide el rol administrativo sin usar IA. */
const ADMIN_PROFILE_RULES: readonly { pattern: RegExp; profile: AdminProfile }[] = [
  { pattern: /\b(recruiter|people|talent|rrhh|rr\.?\s*hh\.?|recursos humanos)\b/i, profile: "rrhh" },
  { pattern: /\b(contable|contabilidad|accounting|accountant|contador)\b/i, profile: "contabilidad" },
  { pattern: /\b(analista financiero|finance|finanzas|tesorer(?:o|a|ia)?)\b/i, profile: "finanzas" },
  { pattern: /\b(ventas|sales|comercial|account executive|ejecutivo de cuentas)\b/i, profile: "ventas" },
  { pattern: /\b(operaciones|operations|supply|logistica|logística)\b/i, profile: "operaciones" },
  { pattern: /\b(administrativ\w*|assistant|asistente)\b/i, profile: "administracion" },
];

/** Asigna un rol administrativo por palabras del título; si no reconoce el puesto, devuelve `other`. */
export function adminProfileFor(title: string): AdminProfile | "other" {
  for (const rule of ADMIN_PROFILE_RULES) {
    if (rule.pattern.test(title)) return rule.profile;
  }
  return "other";
}

export function techKinds(title: string, description: string, matchers: readonly TechMatcher[]): LightResult[] {
  const text = title + "\n" + description.slice(0, 20000);
  const found: LightResult[] = [];
  for (const m of matchers) {
    const match = m.re.exec(text);
    if (match === null) continue;
    found.push({ kind: kindForMention(text, match.index, title, m), competencyId: m.id });
  }
  return found;
}

export async function saveLight(db: pg.Pool, jobId: number, profileSlug: string, results: readonly LightResult[]): Promise<void> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM requirement WHERE job_id = $1", [jobId]);
    for (const r of results) {
      const inserted = await client.query<{ id: number }>("INSERT INTO requirement (job_id, kind) VALUES ($1, $2) RETURNING id", [jobId, r.kind]);
      const id = inserted.rows[0]?.id;
      if (id !== undefined) await client.query("INSERT INTO requirement_option (requirement_id, competency_id) VALUES ($1, $2)", [id, r.competencyId]);
    }
    await client.query(
      "UPDATE job SET profile_id = $2, ai_provider = 'rules', classified_at = now(), classification_status = 'classified' WHERE id = $1",
      [jobId, await profileIdBySlug(client, profileSlug)],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
