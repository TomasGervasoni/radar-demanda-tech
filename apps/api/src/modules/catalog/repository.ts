import type pg from "pg";
import type { CompetencyType } from "@radar/shared";

/** Módulo de Catálogo: dueño de profile, competency y competency_alias. */

/** Clave de búsqueda: minúsculas y espacios simples. "  ReactJS " -> "reactjs". */
export function aliasKey(name: string): string {
  return name.trim().replace(/\s+/g, " ").toLowerCase();
}

/**
 * RN-03: lleva un nombre al id de su competencia. Busca por alias; si no existe,
 * crea la competencia SIN aprobar (no cuenta en rankings hasta que el admin la revise).
 */
export async function resolveCompetency(
  db: pg.PoolClient,
  name: string,
  type: CompetencyType,
): Promise<number> {
  const key = aliasKey(name);
  const found = await db.query<{ competency_id: number }>(
    "SELECT competency_id FROM competency_alias WHERE alias = $1",
    [key],
  );
  const existing = found.rows[0];
  if (existing !== undefined) return existing.competency_id;

  // ON CONFLICT: si otra ejecución la creó con distinta mayúscula, se reutiliza.
  const created = await db.query<{ id: number }>(
    `INSERT INTO competency (name, type) VALUES ($1, $2)
     ON CONFLICT ((lower(name))) DO UPDATE SET name = competency.name
     RETURNING id`,
    [name.trim().replace(/\s+/g, " "), type],
  );
  const id = created.rows[0]?.id;
  if (id === undefined) throw new Error(`No se pudo crear la competencia ${name}`);
  await db.query(
    "INSERT INTO competency_alias (alias, competency_id) VALUES ($1, $2) ON CONFLICT (alias) DO NOTHING",
    [key, id],
  );
  return id;
}

export async function profileIdBySlug(db: pg.PoolClient, slug: string): Promise<number | null> {
  const result = await db.query<{ id: number }>("SELECT id FROM profile WHERE slug = $1", [slug]);
  return result.rows[0]?.id ?? null;
}
