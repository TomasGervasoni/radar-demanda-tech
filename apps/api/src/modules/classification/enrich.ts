import type pg from "pg";
import type { Sector } from "@radar/shared";

/**
 * Enriquecimiento determinista de la clasificación. La IA local (7B) a veces copia frases enteras
 * ("JavaScript y/o Python", "SQL (PostgreSQL)", "Control de versiones con Git") en vez de nombres
 * sueltos, y esas frases quedan "sin aprobar": la tecnología existe en la oferta pero no se cuenta.
 * Acá se busca en el texto cada tecnología APROBADA del catálogo (y sus alias) y, si la IA no la
 * extrajo, se agrega como requisito. Hereda lo indispensable/deseable de la frase donde aparecía;
 * si no estaba en ninguna, queda como deseable. Es la misma regla que ve el admin en /admin/datos.
 */
export interface TechMatcher { id: number; name: string; re: RegExp }

/** Nombres que son palabras comunes o una sola letra: solo se aceptan por alias explícito ("golang", "express.js"). */
const AMBIGUOUS_NAMES = new Set(["go", "c", "r", "express", "spark", "swift", "excel", "agile"]);

const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export function buildMatcher(id: number, name: string, aliases: readonly string[]): TechMatcher | null {
  const names = [...(AMBIGUOUS_NAMES.has(name.toLowerCase()) ? [] : [name.toLowerCase()]), ...aliases.filter((a) => a.length >= 2)];
  if (names.length === 0) return null;
  const re = new RegExp("(^|[^a-z0-9+#.])(" + names.map(escapeRe).join("|") + ")([^a-z0-9+#]|$)", "i");
  return { id, name, re };
}

export function findMentions(text: string, matchers: readonly TechMatcher[]): TechMatcher[] {
  return matchers.filter((m) => m.re.test(text));
}

export async function loadMatchers(db: pg.Pool, sector: Sector = "it"): Promise<TechMatcher[]> {
  const rows = await db.query<{ id: number; name: string; aliases: string[] }>(
    `SELECT c.id, c.name, coalesce(array_agg(a.alias) FILTER (WHERE a.alias IS NOT NULL), '{}') AS aliases
       FROM competency c LEFT JOIN competency_alias a ON a.competency_id = c.id
      WHERE c.is_approved AND c.type = 'technology' AND c.sector IN ($1, 'both')
      GROUP BY c.id`,
    [sector],
  );
  return rows.rows.flatMap((r) => {
    const m = buildMatcher(r.id, r.name, r.aliases);
    return m === null ? [] : [m];
  });
}

/** Agrega a la oferta las tecnologías aprobadas que aparecen en el texto y la IA no extrajo. Devuelve cuántas agregó. */
export async function enrichJob(db: pg.Pool, jobId: number, matchers: readonly TechMatcher[]): Promise<number> {
  const job = await db.query<{ title: string; description: string }>("SELECT title, description FROM job WHERE id = $1", [jobId]);
  const row = job.rows[0];
  if (row === undefined) return 0;
  const present = await db.query<{ competency_id: number; name: string; kind: "required" | "nice_to_have" }>(
    `SELECT o.competency_id, c.name, r.kind FROM requirement r
       JOIN requirement_option o ON o.requirement_id = r.id JOIN competency c ON c.id = o.competency_id WHERE r.job_id = $1`,
    [jobId],
  );
  const have = new Set(present.rows.map((p) => p.competency_id));
  const missing = findMentions(row.title + " " + row.description.slice(0, 20000), matchers).filter((m) => !have.has(m.id));
  for (const m of missing) {
    // ¿Alguna frase sin aprobar ya la nombraba? Entonces hereda su tipo (indispensable/deseable).
    const needle = m.name.toLowerCase();
    const phrase = present.rows.find((p) => p.name.toLowerCase().includes(needle));
    const kind = phrase?.kind ?? "nice_to_have";
    const inserted = await db.query<{ id: number }>("INSERT INTO requirement (job_id, kind) VALUES ($1, $2) RETURNING id", [jobId, kind]);
    const requirementId = inserted.rows[0]?.id;
    if (requirementId !== undefined) {
      await db.query("INSERT INTO requirement_option (requirement_id, competency_id) VALUES ($1, $2)", [requirementId, m.id]);
    }
  }
  return missing.length;
}
