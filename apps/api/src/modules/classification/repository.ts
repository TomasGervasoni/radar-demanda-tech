import type pg from "pg";
import type { ClassifyResponse, Sector } from "@radar/shared";
import { profileIdBySlug, resolveCompetency } from "../catalog/repository.ts";

/** Módulo de Clasificación: escribe requirement, requirement_option y los campos de IA de job. */

export interface PendingJob {
  id: number;
  title: string;
  description: string;
  sector: Sector;
}

export async function pendingJobs(db: pg.Pool, limit: number): Promise<PendingJob[]> {
  const result = await db.query<PendingJob>(
    // Se intercalan las fuentes (la más nueva de cada una primero) para que la muestra no quede
    // dominada por una sola (y primero las de los últimos 90 días, que son las que cuentan): antes Himalayas, la que más publica, se llevaba el 80%.
    `SELECT id, title, description, sector FROM job
      WHERE classification_status = 'pending' AND is_active
      ORDER BY (published_at < now() - interval '90 days'), row_number() OVER (PARTITION BY source_id ORDER BY published_at DESC), published_at DESC
      LIMIT $1`,
    [limit],
  );
  return result.rows;
}

export async function countPending(db: pg.Pool): Promise<number> {
  const result = await db.query<{ n: string }>(
    "SELECT count(*) AS n FROM job WHERE classification_status = 'pending' AND is_active",
  );
  return Number(result.rows[0]?.n ?? 0);
}

/**
 * Guarda una clasificación en una sola transacción: o queda todo o nada.
 * Los datos que trajo la fuente (seniority, modalidad, países) ganan; la IA solo completa huecos.
 */
export async function saveClassification(db: pg.Pool, jobId: number, response: ClassifyResponse): Promise<void> {
  const c = response.classification;
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM requirement WHERE job_id = $1", [jobId]);

    for (const requirement of c.requirements) {
      const ids = new Set<number>();
      for (const option of requirement.options) ids.add(await resolveCompetency(client, option.name, option.type));
      const inserted = await client.query<{ id: number }>(
        "INSERT INTO requirement (job_id, kind) VALUES ($1, $2) RETURNING id",
        [jobId, requirement.kind],
      );
      const requirementId = inserted.rows[0]?.id;
      if (requirementId === undefined) throw new Error("No se pudo guardar el requisito");
      await client.query(
        "INSERT INTO requirement_option (requirement_id, competency_id) SELECT $1, unnest($2::int[])",
        [requirementId, [...ids]],
      );
    }

    await client.query(
      `UPDATE job SET
         profile_id = $2, ai_provider = $3, classified_at = now(), classification_status = 'classified',
         seniority = COALESCE(seniority, $4), work_mode = COALESCE(work_mode, $5),
         countries = CASE WHEN cardinality(countries) = 0 THEN $6::text[] ELSE countries END
       WHERE id = $1`,
      [jobId, await profileIdBySlug(client, c.profile), response.provider, c.seniority, c.workMode, c.countries],
    );
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/** HU-02: lo que no se pudo clasificar queda para revisión del admin. */
export async function markNeedsReview(db: pg.Pool, jobId: number): Promise<void> {
  await db.query("UPDATE job SET classification_status = 'needs_review' WHERE id = $1", [jobId]);
}

/**
 * Reglas por título que mandan sobre lo que haya decidido la IA o el modelo: "Forward Deployed Engineer" en el título
 * es inequívoco (rol `fde`). Se corre después de clasificar, antes de refrescar las vistas. Devuelve cuántas ofertas movió.
 */
export async function applyTitleRoleRules(db: pg.Pool): Promise<number> {
  const result = await db.query(
    `UPDATE job SET profile_id = fde.id
       FROM (SELECT id FROM profile WHERE slug = 'fde') fde
      WHERE job.profile_id IS DISTINCT FROM fde.id AND job.title ~* '(forward.?deployed|\yfde\y)'`,
  );
  return result.rowCount ?? 0;
}
