import type pg from "pg";
import type { JobInput, JobListItem, SourceSlug } from "@radar/shared";

/** Acceso a las tablas del módulo de Ingesta: source, import_run y job. */

export async function getSourceId(db: pg.Pool, slug: SourceSlug): Promise<number> {
  const result = await db.query<{ id: number }>("SELECT id FROM source WHERE slug = $1", [slug]);
  const row = result.rows[0];
  if (row === undefined) throw new Error(`La fuente ${slug} no existe en la tabla source`);
  return row.id;
}

export async function startImportRun(db: pg.Pool, sourceId: number): Promise<{ id: number; startedAt: Date }> {
  const result = await db.query<{ id: number; started_at: Date }>(
    "INSERT INTO import_run (source_id) VALUES ($1) RETURNING id, started_at",
    [sourceId],
  );
  const row = result.rows[0];
  if (row === undefined) throw new Error("No se pudo registrar la ejecución");
  return { id: row.id, startedAt: row.started_at };
}

export interface RunCounts {
  newCount: number;
  updatedCount: number;
  errorCount: number;
}

export async function finishImportRun(
  db: pg.Pool,
  runId: number,
  status: "succeeded" | "failed",
  counts: RunCounts,
  errorMessage: string | null,
): Promise<void> {
  await db.query(
    `UPDATE import_run
        SET finished_at = now(), status = $2, new_count = $3, updated_count = $4,
            error_count = $5, error_message = $6
      WHERE id = $1`,
    [runId, status, counts.newCount, counts.updatedCount, counts.errorCount, errorMessage],
  );
}

/**
 * Inserta la oferta o, si ya existe (misma fuente + id externo), la actualiza (RN-15).
 * Devuelve "new" o "updated". `xmax = 0` es verdadero solo cuando la fila es nueva.
 */
export async function upsertJob(db: pg.Pool, sourceId: number, job: JobInput): Promise<"new" | "updated"> {
  const result = await db.query<{ inserted: boolean }>(
    `INSERT INTO job (source_id, external_id, title, description, original_url, company, countries,
                      work_mode, job_type, seniority, salary_min, salary_max, currency, salary_period,
                      published_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15)
     ON CONFLICT (source_id, external_id) DO UPDATE SET
       title = EXCLUDED.title, description = EXCLUDED.description,
       original_url = EXCLUDED.original_url, company = EXCLUDED.company,
       countries = EXCLUDED.countries, work_mode = EXCLUDED.work_mode,
       job_type = EXCLUDED.job_type, seniority = EXCLUDED.seniority,
       salary_min = EXCLUDED.salary_min, salary_max = EXCLUDED.salary_max,
       currency = EXCLUDED.currency, salary_period = EXCLUDED.salary_period,
       published_at = EXCLUDED.published_at,
       is_active = TRUE, last_seen_at = now(), updated_at = now()
     RETURNING (xmax = 0) AS inserted`,
    [
      sourceId, job.externalId, job.title, job.description, job.originalUrl, job.company,
      job.countries, job.workMode, job.jobType, job.seniority, job.salaryMin, job.salaryMax,
      job.currency, job.salaryPeriod, job.publishedAt,
    ],
  );
  return result.rows[0]?.inserted === true ? "new" : "updated";
}

/** RN-16: las ofertas que no aparecieron en una corrida completa quedan cerradas. */
export async function closeUnseenJobs(db: pg.Pool, sourceId: number, runStartedAt: Date): Promise<number> {
  const result = await db.query(
    "UPDATE job SET is_active = FALSE, updated_at = now() WHERE source_id = $1 AND is_active AND last_seen_at < $2",
    [sourceId, runStartedAt],
  );
  return result.rowCount ?? 0;
}

export interface ListJobsParams {
  limit: number;
  offset: number;
}

/** Ofertas vigentes, de la más nueva a la más vieja, con su fuente (RN-18). */
export async function listJobs(db: pg.Pool, params: ListJobsParams): Promise<{ total: number; items: JobListItem[] }> {
  const [rows, total] = await Promise.all([
    db.query<JobRow>(
      `SELECT j.id, j.title, j.company, s.slug AS source_slug, s.name AS source_name, j.original_url,
              j.countries, j.work_mode, j.job_type, j.seniority, j.salary_min, j.salary_max,
              j.currency, j.salary_period, j.published_at
         FROM job j JOIN source s ON s.id = j.source_id
        WHERE j.is_active
        ORDER BY j.published_at DESC, j.id DESC
        LIMIT $1 OFFSET $2`,
      [params.limit, params.offset],
    ),
    db.query<{ total: string }>("SELECT count(*) AS total FROM job WHERE is_active"),
  ]);
  return { total: Number(total.rows[0]?.total ?? 0), items: rows.rows.map(toListItem) };
}

interface JobRow {
  id: number;
  title: string;
  company: string | null;
  source_slug: SourceSlug;
  source_name: string;
  original_url: string;
  countries: string[];
  work_mode: JobListItem["workMode"];
  job_type: JobListItem["jobType"];
  seniority: JobListItem["seniority"];
  salary_min: string | null; // pg devuelve NUMERIC como texto para no perder precisión
  salary_max: string | null;
  currency: string | null;
  salary_period: JobListItem["salaryPeriod"];
  published_at: Date;
}

function toListItem(row: JobRow): JobListItem {
  return {
    id: row.id,
    title: row.title,
    company: row.company,
    source: { slug: row.source_slug, name: row.source_name },
    originalUrl: row.original_url,
    countries: row.countries,
    workMode: row.work_mode,
    jobType: row.job_type,
    seniority: row.seniority,
    salaryMin: row.salary_min === null ? null : Number(row.salary_min),
    salaryMax: row.salary_max === null ? null : Number(row.salary_max),
    currency: row.currency?.trim() ?? null,
    salaryPeriod: row.salary_period,
    publishedAt: row.published_at.toISOString(),
  };
}

/** Cuántas veces se consultó la fuente en las últimas 24 h y su límite diario (Remotive: 4). */
export async function countRecentRuns(db: pg.Pool, slug: SourceSlug): Promise<{ count: number; limit: number | null }> {
  const result = await db.query<{ count: string; limit: number | null }>(
    `SELECT count(r.id) AS count, s.max_requests_per_day AS limit
       FROM source s LEFT JOIN import_run r ON r.source_id = s.id AND r.started_at > now() - interval '24 hours'
      WHERE s.slug = $1
      GROUP BY s.max_requests_per_day`,
    [slug],
  );
  const row = result.rows[0];
  return { count: Number(row?.count ?? 0), limit: row?.limit ?? null };
}
