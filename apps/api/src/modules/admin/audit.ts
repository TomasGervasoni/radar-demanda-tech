import type pg from "pg";
import { DataAuditSchema, THRESHOLDS } from "@radar/shared";
import type { DataAudit } from "@radar/shared";

const n = (v: unknown) => Number(v ?? 0);
const escapeRe = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Métricas del modelo propio de ML, pedidas al clasificador; null si no responde o no está entrenado. */
async function fetchMlMetrics(): Promise<DataAudit["ml"]> {
  try {
    const response = await fetch((process.env["CLASSIFIER_URL"] ?? "http://localhost:8000") + "/ml/metrics", { signal: AbortSignal.timeout(3000) });
    if (!response.ok) return null;
    return DataAuditSchema.shape.ml.parse(await response.json());
  } catch {
    return null;
  }
}

/** Auditoría para el admin: números absolutos de cada filtro y validación del conteo contra una búsqueda de texto simple. */
export async function dataAudit(db: pg.Pool): Promise<DataAudit> {
  const days = THRESHOLDS.wildcardDays;
  const bySource = await db.query(
    `SELECT s.slug AS source, count(*) AS total,
            count(*) FILTER (WHERE j.is_active) AS active, count(*) FILTER (WHERE NOT j.is_active) AS closed,
            count(*) FILTER (WHERE j.classification_status = 'classified') AS classified,
            count(*) FILTER (WHERE j.classification_status = 'pending') AS pending,
            count(*) FILTER (WHERE j.classification_status = 'needs_review') AS needs_review
       FROM job j JOIN source s ON s.id = j.source_id GROUP BY s.slug ORDER BY s.slug`,
  );
  const f = (
    await db.query(
      `SELECT count(*) AS total,
              count(*) FILTER (WHERE NOT is_active) AS closed,
              count(*) FILTER (WHERE description IS NULL OR length(trim(description)) < 50) AS empty_short,
              count(*) FILTER (WHERE title ~ '&#?[a-zA-Z0-9]+;' OR description ~ '&#x?[0-9a-fA-F]+;' OR length(title) > 200) AS badly,
              count(*) FILTER (WHERE classification_status = 'pending') AS pending,
              count(*) FILTER (WHERE classification_status = 'needs_review') AS needs_review,
              count(*) FILTER (WHERE classification_status = 'classified') AS classified
         FROM job`,
    )
  ).rows[0];
  const dup = (
    await db.query(
      `SELECT coalesce(sum(c - 1), 0) AS n FROM (SELECT count(*) AS c FROM job GROUP BY lower(title), lower(coalesce(company, '')) HAVING count(*) > 1) x`,
    )
  ).rows[0];
  const inCalc = (await db.query("SELECT count(*) AS n FROM mv_classified_job")).rows[0];
  const denom = (
    await db.query("SELECT count(*) AS n FROM mv_classified_job WHERE published_at >= now() - make_interval(days => $1)", [days])
  ).rows[0];
  const denominator = n(denom?.n);

  const top = await db.query(
    `SELECT competency_name AS name, competency_type AS type, count(*) AS mentioned, count(*) FILTER (WHERE is_required) AS required
       FROM mv_job_competency WHERE published_at >= now() - make_interval(days => $1)
      GROUP BY 1, 2 ORDER BY count(*) DESC, count(*) FILTER (WHERE is_required) DESC LIMIT 15`,
    [days],
  );
  const topRows = await Promise.all(
    top.rows.map(async (r) => {
      let textMentions: number | null = null;
      if (r.type === "technology") {
        const re = `(^|[^a-z0-9])${escapeRe(String(r.name).toLowerCase())}([^a-z0-9]|$)`;
        const t = await db.query(
          `SELECT count(*) AS n FROM mv_classified_job m JOIN job j ON j.id = m.job_id
            WHERE m.published_at >= now() - make_interval(days => $1) AND lower(j.description) ~ $2`,
          [days, re],
        );
        textMentions = n(t.rows[0]?.n);
      }
      return { name: String(r.name), type: String(r.type), mentioned: n(r.mentioned), required: n(r.required), textMentions };
    }),
  );

  const pick = (
    await db.query(
      `SELECT j.id, s.slug AS source, j.title, j.company, j.countries, j.work_mode, j.job_type, j.seniority, j.published_at,
              j.original_url, left(j.description, 700) AS description_start, length(j.description) AS description_length, p.slug AS profile
         FROM mv_classified_job m JOIN job j ON j.id = m.job_id JOIN source s ON s.id = j.source_id JOIN profile p ON p.id = j.profile_id
        WHERE (SELECT count(*) FROM requirement r WHERE r.job_id = j.id) >= 5 AND j.title ~* '(developer|desarrollador|engineer)' AND j.title !~* 'sales'
        ORDER BY j.published_at DESC LIMIT 1`,
    )
  ).rows[0];
  let sample: DataAudit["sample"] = null;
  if (pick !== undefined) {
    const reqs = await db.query(
      `SELECT r.kind, array_agg(c.name ORDER BY c.name) AS options FROM requirement r
         JOIN requirement_option o ON o.requirement_id = r.id JOIN competency c ON c.id = o.competency_id
        WHERE r.job_id = $1 GROUP BY r.id, r.kind ORDER BY r.kind, r.id`,
      [pick.id],
    );
    const { profile, ...raw } = pick as Record<string, unknown>;
    sample = {
      raw,
      classified: { profile: String(profile), requirements: reqs.rows.map((r) => ({ kind: String(r.kind), options: r.options as string[] })) },
    };
  }

  const ml = await fetchMlMetrics();

  return {
    checkedAt: new Date().toISOString(),
    days,
    bySource: bySource.rows.map((r) => ({
      source: String(r.source), total: n(r.total), active: n(r.active), closed: n(r.closed),
      classified: n(r.classified), pending: n(r.pending), needsReview: n(r.needs_review),
    })),
    funnel: {
      total: n(f?.total), closed: n(f?.closed), emptyOrShort: n(f?.empty_short), badlyWritten: n(f?.badly), duplicates: n(dup?.n),
      pending: n(f?.pending), needsReview: n(f?.needs_review), classified: n(f?.classified),
      excludedNonIt: Math.max(0, n(f?.classified) - n(inCalc?.n)), inCalculation: n(inCalc?.n),
    },
    denominator,
    top: topRows,
    ml,
    sample,
  };
}
