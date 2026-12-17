import type pg from "pg";
import { detectUncompared, yearsRequired } from "@radar/shared";
import type {
  ApplyOutcome,
  ApplyResult,
  CompetencyType,
  FeedItem,
  JobListItem,
  Me,
  PlanStep,
  Sector,
  TrackingStatus,
  UserCompetency,
  UserCompetencyInput,
} from "@radar/shared";

/** Módulo de Recomendación: dueño de user_competency. Lee requisitos y catálogo por SQL de solo lectura. */

export async function listUserCompetencies(db: pg.Pool, userId: number, sector: Sector): Promise<UserCompetency[]> {
  const result = await db.query<{ id: number; name: string; type: CompetencyType; evidence_url: string | null }>(
    `SELECT c.id, c.name, c.type, uc.evidence_url FROM user_competency uc
       JOIN competency c ON c.id = uc.competency_id
      WHERE uc.user_id = $1 AND c.sector IN ($2, 'both')
      ORDER BY c.type, c.name`,
    [userId, sector],
  );
  return result.rows.map((r) => ({ competency: { id: r.id, name: r.name, type: r.type }, evidenceUrl: r.evidence_url }));
}

/** Reemplaza todas las competencias del usuario en una transacción. Solo acepta competencias aprobadas del sector. */
export async function replaceUserCompetencies(
  db: pg.Pool,
  userId: number,
  items: UserCompetencyInput[],
  sector: Sector,
): Promise<void> {
  const client = await db.connect();
  try {
    await client.query("BEGIN");
    await client.query("DELETE FROM user_competency WHERE user_id = $1", [userId]);
    if (items.length > 0) {
      await client.query(
        `INSERT INTO user_competency (user_id, competency_id, evidence_url)
         SELECT $1, t.id, t.url FROM unnest($2::int[], $3::text[]) AS t(id, url)
         JOIN competency c ON c.id = t.id AND c.is_approved AND c.sector IN ($4, 'both')
         ON CONFLICT DO NOTHING`,
        [userId, items.map((i) => i.competencyId), items.map((i) => i.evidenceUrl), sector],
      );
    }
    await client.query("COMMIT");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}

/** Nombres del catálogo aprobado del sector: se le pasan a la IA para que use solo nombres válidos. */
export async function approvedNames(db: pg.Pool, sector: Sector): Promise<string[]> {
  const r = await db.query<{ name: string }>(
    "SELECT name FROM competency WHERE is_approved AND sector IN ($1, 'both') ORDER BY name",
    [sector],
  );
  return r.rows.map((x) => x.name);
}

/**
 * Carga las competencias detectadas en un CV (por nombre o alias, sin distinguir mayúsculas) sin borrar
 * las que el usuario ya tenía. Lo que no está en el catálogo aprobado del sector se devuelve en `unknown`.
 */
export async function addUserCompetenciesByName(
  db: pg.Pool,
  userId: number,
  names: string[],
  preview: boolean,
  sector: Sector,
) {
  const found = await db.query<{ id: number; name: string; asked: string }>(
    `SELECT DISTINCT c.id, c.name, n.asked FROM unnest($1::text[]) AS n(asked)
       JOIN competency c ON c.is_approved AND c.sector IN ($2, 'both')
        AND (lower(c.name) = lower(n.asked)
          OR c.id IN (SELECT competency_id FROM competency_alias WHERE alias = lower(n.asked)))`,
    [names, sector],
  );
  const ids = [...new Set(found.rows.map((r) => r.id))];
  if (!preview && ids.length > 0) {
    await db.query(
      "INSERT INTO user_competency (user_id, competency_id) SELECT $1, unnest($2::int[]) ON CONFLICT DO NOTHING",
      [userId, ids],
    );
  }
  const matched = new Set(found.rows.map((r) => r.asked));
  return {
    added: [...new Map(found.rows.map((r) => [r.id, { id: r.id, name: r.name }])).values()],
    unknown: names.filter((n) => !matched.has(n)),
  };
}

/** Autocompletado del catálogo (HU-07): solo competencias aprobadas del sector, nada de texto libre. */
export async function searchCompetencies(db: pg.Pool, q: string, limit: number, sector: Sector) {
  const result = await db.query<{ id: number; name: string; type: CompetencyType }>(
    `SELECT DISTINCT c.id, c.name, c.type, (lower(c.name) = lower($1)) AS exact
       FROM competency c LEFT JOIN competency_alias a ON a.competency_id = c.id
      WHERE c.is_approved AND c.sector IN ($3, 'both')
        AND (c.name ILIKE '%' || $1 || '%' OR a.alias LIKE lower($1) || '%')
      ORDER BY exact DESC, c.name LIMIT $2`,
    [q, limit, sector],
  );
  return result.rows.map((r) => ({ id: r.id, name: r.name, type: r.type }));
}

/**
 * Grupos de requisitos de cada oferta vigente del sector, marcando si el usuario cumple cada grupo
 * (RN-02: alcanza con una de las alternativas). Solo cuentan opciones aprobadas visibles.
 */
const GROUPS_SQL = `
  WITH uc AS (
    SELECT uc.competency_id FROM user_competency uc
      JOIN competency visible ON visible.id = uc.competency_id
     WHERE uc.user_id = $1 AND visible.sector IN ($5, 'both')
  ), g AS (
    SELECT r.job_id, r.id AS requirement_id, r.kind,
           bool_or(o.competency_id IN (SELECT competency_id FROM uc)) AS met,
           string_agg(c.name, ' o ' ORDER BY c.name) AS label
      FROM requirement r
      JOIN requirement_option o ON o.requirement_id = r.id
      JOIN competency c ON c.id = o.competency_id AND c.is_approved AND c.sector IN ($5, 'both')
      JOIN job j ON j.id = r.job_id AND j.is_active AND j.sector = $5
     GROUP BY r.job_id, r.id, r.kind
  )`;

/** RN-12: las preferencias del usuario filtran antes de calcular la cobertura. */
const PREFERENCES_SQL = `
  ($2::text IS NULL OR j.seniority IS NULL OR j.seniority = $2)
  AND (cardinality($3::text[]) = 0 OR j.work_mode IS NULL OR j.work_mode = ANY($3))
  AND (cardinality($4::text[]) = 0 OR cardinality(j.countries) = 0
       OR EXISTS (SELECT 1 FROM unnest(j.countries) c
                  WHERE lower(c) = ANY(SELECT lower(x) FROM unnest($4::text[]) x)
                     OR lower(c) IN ('remote', 'worldwide', 'anywhere', 'latam', 'latin america')))`;

/** Cuántas ofertas vigentes de cada rol (slug del perfil) cumple el usuario al 100% de lo indispensable. */
export async function compatibleJobsByRole(db: pg.Pool, user: Me, sector: Sector): Promise<Map<string, number>> {
  const result = await db.query<{ slug: string; n: string }>(
    `${GROUPS_SQL},
     scored AS (
       SELECT g.job_id, count(*) FILTER (WHERE kind = 'required') AS total,
              count(*) FILTER (WHERE kind = 'required' AND met) AS met
         FROM g GROUP BY g.job_id
     )
     SELECT p.slug, count(*) AS n
       FROM scored sc
       JOIN job j ON j.id = sc.job_id AND j.sector = $5
       JOIN profile p ON p.id = j.profile_id AND p.sector IN ($5, 'both')
      WHERE sc.total > 0 AND sc.met = sc.total AND ${PREFERENCES_SQL}
      GROUP BY p.slug`,
    [user.id, user.seniority, user.workModes, user.countries, sector],
  );
  return new Map(result.rows.map((r) => [r.slug, Number(r.n)]));
}

interface FeedRow {
  id: number; title: string; company: string | null; source_slug: JobListItem["source"]["slug"]; source_name: string;
  original_url: string; countries: string[]; work_mode: JobListItem["workMode"]; job_type: JobListItem["jobType"];
  seniority: JobListItem["seniority"]; salary_min: string | null; salary_max: string | null; currency: string | null;
  salary_period: JobListItem["salaryPeriod"]; published_at: Date; description: string | null; requires_english: boolean; total: string; met: string;
  missing: string[] | null; bonus: string[] | null; tracking: TrackingStatus | null; tracking_note: string | null; compatible_count: string; total_count: string;
}

/** RN-10 / RN-11: solo incluye ofertas donde se cumplen todos los requisitos indispensables. */
export async function feed(
  db: pg.Pool,
  user: Me,
  limit: number,
  offset: number,
  status: TrackingStatus | null,
  sector: Sector,
) {
  const result = await db.query<FeedRow>(
    `${GROUPS_SQL},
     scored AS (
       SELECT g.job_id,
              count(*) FILTER (WHERE kind = 'required') AS total,
              count(*) FILTER (WHERE kind = 'required' AND met) AS met,
              array_agg(label) FILTER (WHERE kind = 'required' AND NOT met) AS missing,
              array_agg(label) FILTER (WHERE kind = 'nice_to_have' AND met) AS bonus
         FROM g GROUP BY g.job_id
     )
     SELECT j.id, j.title, j.company, s.slug AS source_slug, s.name AS source_name, j.original_url, j.countries,
            j.work_mode, j.job_type, j.seniority, j.salary_min, j.salary_max, j.currency, j.salary_period,
            j.published_at, j.description,
            EXISTS (SELECT 1 FROM requirement rq JOIN requirement_option ro ON ro.requirement_id = rq.id
                      JOIN competency ce ON ce.id = ro.competency_id AND ce.sector IN ($5, 'both')
                     WHERE rq.job_id = j.id AND rq.kind = 'required' AND ce.name = 'Inglés') AS requires_english,
            sc.total, sc.met, sc.missing, sc.bonus, t.status AS tracking, t.note AS tracking_note,
            count(*) FILTER (WHERE sc.met = sc.total) OVER () AS compatible_count, count(*) OVER () AS total_count
       FROM scored sc
       JOIN job j ON j.id = sc.job_id AND j.sector = $5
       JOIN profile p ON p.id = j.profile_id AND p.sector IN ($5, 'both')
       JOIN source s ON s.id = j.source_id
       LEFT JOIN job_tracking t ON t.job_id = j.id AND t.user_id = $1
      WHERE sc.total > 0 AND sc.met = sc.total
        AND (CASE WHEN $8::text IS NULL THEN t.status IS DISTINCT FROM 'discarded' ELSE t.status = $8 END)
        AND ${PREFERENCES_SQL}
      ORDER BY (sc.met = sc.total) DESC, j.published_at DESC
      LIMIT $6 OFFSET $7`,
    [user.id, user.seniority, user.workModes, user.countries, sector, limit, offset, status],
  );
  const items: FeedItem[] = result.rows.map((r) => ({
    job: {
      id: r.id, title: r.title, company: r.company, source: { slug: r.source_slug, name: r.source_name },
      originalUrl: r.original_url, countries: r.countries, workMode: r.work_mode, jobType: r.job_type,
      seniority: r.seniority, salaryMin: r.salary_min === null ? null : Number(r.salary_min),
      salaryMax: r.salary_max === null ? null : Number(r.salary_max), currency: r.currency?.trim() ?? null,
      salaryPeriod: r.salary_period, publishedAt: r.published_at.toISOString(),
    },
    coverage: Math.floor((Number(r.met) * 100) / Number(r.total)),
    missing: r.missing ?? [],
    bonus: r.bonus ?? [],
    requiresEnglish: r.requires_english,
    yearsAsked: yearsRequired(`${r.title} ${r.description ?? ""}`),
    notCompared: detectUncompared(`${r.title} ${r.description ?? ""}`),
    tracking: r.tracking,
    trackingNote: r.tracking_note,
  }));
  const first = result.rows[0];
  const compatible = first === undefined ? 0 : Number(first.compatible_count);
  const almost = first === undefined ? 0 : Number(first.total_count) - compatible;
  return { compatible, almost, items };
}

/**
 * RN-21 / HU-09: para cada competencia que le falta al usuario, cuántas ofertas pasan a
 * cumplirse al 100% si la aprende (todas sus faltas indispensables la incluyen como opción).
 */
export async function unlocks(db: pg.Pool, user: Me, sector: Sector): Promise<PlanStep[]> {
  const result = await db.query<{
    id: number; name: string; type: CompetencyType; cost: PlanStep["cost"]; jobs: string; avg_salary: string | null;
  }>(
    `${GROUPS_SQL},
     unmet AS (
       SELECT g.job_id, g.requirement_id FROM g JOIN job j ON j.id = g.job_id AND j.sector = $5
        WHERE g.kind = 'required' AND NOT g.met AND ${PREFERENCES_SQL}
     ),
     unmet_count AS (SELECT job_id, count(*) AS n FROM unmet GROUP BY job_id),
     candidate AS (
       SELECT u.job_id, o.competency_id, count(DISTINCT u.requirement_id) AS covers
         FROM unmet u JOIN requirement_option o ON o.requirement_id = u.requirement_id
        GROUP BY u.job_id, o.competency_id
     )
     SELECT c.id, c.name, c.type, c.cost, count(*) AS jobs, avg(j.salary_usd_monthly) AS avg_salary
       FROM candidate k
       JOIN unmet_count uc ON uc.job_id = k.job_id AND uc.n = k.covers
       JOIN competency c ON c.id = k.competency_id AND c.is_approved AND c.sector IN ($5, 'both')
       JOIN job j ON j.id = k.job_id AND j.sector = $5
      GROUP BY c.id ORDER BY jobs DESC, c.name LIMIT 200`,
    [user.id, user.seniority, user.workModes, user.countries, sector],
  );
  return result.rows.map((r) => ({
    competency: { id: r.id, name: r.name, type: r.type },
    unlocksJobs: Number(r.jobs),
    avgSalaryUsd: r.avg_salary === null ? null : Math.round(Number(r.avg_salary)),
    cost: r.cost,
  }));
}

/** Guarda seguimiento solo si la oferta pertenece al sector de la sesión. */
export async function setTracking(
  db: pg.Pool,
  userId: number,
  jobId: number,
  status: TrackingStatus | null,
  sector: Sector,
): Promise<boolean> {
  if (status === null) {
    const existing = await db.query<{ id: number }>(
      "SELECT id FROM job WHERE id = $1 AND sector = $2",
      [jobId, sector],
    );
    if (existing.rows[0] === undefined) return false;
    await db.query("DELETE FROM job_tracking WHERE user_id = $1 AND job_id = $2", [userId, jobId]);
    return true;
  }
  const result = await db.query(
    `INSERT INTO job_tracking (user_id, job_id, status)
     SELECT $1, j.id, $3 FROM job j
      WHERE j.id = $2 AND j.sector = $4
     ON CONFLICT (user_id, job_id) DO UPDATE SET status = EXCLUDED.status, note = NULL, updated_at = now()`,
    [userId, jobId, status, sector],
  );
  return (result.rowCount ?? 0) > 0;
}

/**
 * Aplica el JSON de resultados que devolvió la IA del usuario: "applied" y "discarded" se guardan como seguimiento
 * (con la nota); "pending" no cambia nada. Los ids que no existen en el sector se informan aparte.
 */
export async function applyResults(
  db: pg.Pool,
  userId: number,
  results: readonly ApplyResult[],
  sector: Sector,
): Promise<ApplyOutcome> {
  const existing = await db.query<{ id: number }>(
    "SELECT id FROM job WHERE id = ANY($1::int[]) AND sector = $2",
    [results.map((r) => r.id), sector],
  );
  const known = new Set(existing.rows.map((r) => r.id));
  const outcome: ApplyOutcome = { applied: 0, discarded: 0, skipped: 0, unknown: [] };
  for (const r of results) {
    if (!known.has(r.id)) { outcome.unknown.push(r.id); continue; }
    if (r.status === "pending") { outcome.skipped++; continue; }
    await db.query(
      `INSERT INTO job_tracking (user_id, job_id, status, note) VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, job_id) DO UPDATE SET status = EXCLUDED.status, note = EXCLUDED.note, updated_at = now()`,
      [userId, r.id, r.status, r.note ?? null],
    );
    outcome[r.status]++;
  }
  return outcome;
}
