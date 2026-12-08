import type pg from "pg";

export interface JobHit {
  id: number;
  title: string;
  company: string | null;
  source: string;
  url: string;
  snippet: string;
}

interface JobRow {
  id: number;
  title: string;
  company: string | null;
  source: string;
  url: string;
  snippet: string;
}

const searchSql = `
  SELECT job.id, job.title, job.company, source.name AS source,
         job.original_url AS url, left(coalesce(job.description, ''), 300) AS snippet
  FROM job
  JOIN source ON source.id = job.source_id
  WHERE job.is_active
    AND to_tsvector('simple', job.title || ' ' || coalesce(job.description, ''))
        @@ websearch_to_tsquery('simple', $1)
  ORDER BY ts_rank(
    to_tsvector('simple', job.title || ' ' || coalesce(job.description, '')),
    websearch_to_tsquery('simple', $1)
  ) DESC, job.published_at DESC
  LIMIT $2
`;

const orSearchSql = `
  SELECT job.id, job.title, job.company, source.name AS source,
         job.original_url AS url, left(coalesce(job.description, ''), 300) AS snippet
  FROM job
  JOIN source ON source.id = job.source_id
  WHERE job.is_active
    AND to_tsvector('simple', job.title || ' ' || coalesce(job.description, ''))
        @@ to_tsquery('simple', $1)
  ORDER BY ts_rank(
    to_tsvector('simple', job.title || ' ' || coalesce(job.description, '')),
    to_tsquery('simple', $1)
  ) DESC, job.published_at DESC
  LIMIT $2
`;

/** Busca ofertas activas por relevancia y, si hace falta, relaja la consulta con OR. */
export async function searchJobs(
  db: pg.Pool,
  question: string,
  limit = 8,
): Promise<JobHit[]> {
  const first = await db.query<JobRow>(searchSql, [question, limit]);
  if (first.rows.length > 0) return first.rows;

  const words = question
    .toLowerCase()
    .replace(/[^a-z0-9áéíóúñü]+/g, " ")
    .split(/\s+/)
    .filter((word) => word.length >= 3);
  if (words.length < 2) return [];

  const query = words.join(" | ");
  const second = await db.query<JobRow>(orSearchSql, [query, limit]);
  return second.rows;
}
