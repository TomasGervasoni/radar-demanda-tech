import type pg from "pg";
import { ADMIN_ROLE_NAMES, PROFILES, THRESHOLDS } from "@radar/shared";
import type {
  CompetencyType, DataStatus, Profile, Ranking, Sector, SectorProfile, SourceSlug, StatsFilter, Trend, WildcardProfile,
} from "@radar/shared";
import { recommendCertifications } from "./certifications.ts";
import { CONCEPTS, CONCEPT_COVERED_BY, TEXT_CONCEPTS, conceptOf, coveredByForConcept, textConcepts } from "./concepts.ts";
import { buildFilters, isInsufficient } from "./filters.ts";
import { ROLE_NAMES } from "./role-names.ts";

/** Módulo de Analítica: solo lee las vistas materializadas. */

interface CountRow {
  competency_id: number;
  competency_name: string;
  competency_type: CompetencyType;
  jobs: string;
  required_jobs: string;
  avg_salary: string | null;
  salary_sample: string;
}

interface RoleCountRow { profile: SectorProfile; jobs: string }

function isItProfile(profile: SectorProfile): profile is Profile {
  return (PROFILES as readonly string[]).includes(profile);
}

function roleName(profile: SectorProfile, sector: Sector): string {
  if (sector === "it") return isItProfile(profile) ? ROLE_NAMES[profile] : profile;
  return ADMIN_ROLE_NAMES[profile] ?? profile;
}

/** Convierte conteos por perfil en participaciones sobre las ofertas del sector. */
export function buildTopRoles(rows: RoleCountRow[], total: number, sector: Sector): WildcardProfile["topRoles"] {
  if (total === 0) return [];
  return rows
    .filter((row) => row.profile !== "other")
    .map((row) => ({ slug: row.profile, name: roleName(row.profile, sector), jobs: Number(row.jobs), share: Number(row.jobs) / total }))
    .sort((a, b) => b.share - a.share)
    .slice(0, 10);
}

export async function sampleSize(db: pg.Pool, where: string, params: unknown[]): Promise<number> {
  const result = await db.query<{ n: string }>(`SELECT count(*) AS n FROM mv_classified_job WHERE ${where}`, params);
  return Number(result.rows[0]?.n ?? 0);
}

export async function competencyCounts(db: pg.Pool, where: string, params: unknown[]): Promise<CountRow[]> {
  const result = await db.query<CountRow>(
    `SELECT competency_id, competency_name, competency_type,
            count(*) AS jobs,
            count(*) FILTER (WHERE is_required) AS required_jobs,
            avg(salary_usd_monthly) AS avg_salary,
            count(salary_usd_monthly) AS salary_sample
       FROM mv_job_competency WHERE ${where}
      GROUP BY competency_id, competency_name, competency_type`,
    params,
  );
  return result.rows;
}

const ref = (r: CountRow) => ({ id: r.competency_id, name: r.competency_name, type: r.competency_type });

interface RequirementRow { job_id: number; competency_id?: number; competency_name: string; competency_type: CompetencyType }
interface JobTextRow { job_id: number; text: string }
interface TextRequirementRow { job_id: number; name: string }

/** Une competencias del catálogo y conceptos del texto contando cada oferta una sola vez. */
export function mergeTextConceptCounts(rows: RequirementRow[], textRows: TextRequirementRow[]): { id: number; name: string; group: "technology" | "concept"; jobs: Set<number>; variants: Set<string> }[] {
  const counts = new Map<string, { id: number; group: "technology" | "concept"; jobs: Set<number>; variants: Set<string> }>();
  for (const row of rows) {
    if (row.competency_type !== "technology") continue;
    const concept = row.competency_name === "LLMs" ? "LLMs / IA generativa" : conceptOf(row.competency_name);
    const name = concept ?? row.competency_name;
    const group = concept === null ? "technology" : "concept";
    const entry = counts.get(name) ?? { id: row.competency_id ?? 0, group, jobs: new Set<number>(), variants: new Set<string>() };
    entry.jobs.add(row.job_id);
    if (group === "concept") entry.variants.add(row.competency_name);
    counts.set(name, entry);
  }
  for (const row of textRows) {
    const conceptIndex = TEXT_CONCEPTS.findIndex((concept) => concept.name === row.name);
    if (conceptIndex < 0) continue;
    const entry = counts.get(row.name) ?? { id: -(100 + conceptIndex), group: "concept", jobs: new Set<number>(), variants: new Set<string>() };
    entry.jobs.add(row.job_id);
    counts.set(row.name, entry);
  }
  return [...counts].map(([name, entry]) => ({ id: entry.id, name, group: entry.group, jobs: entry.jobs, variants: entry.variants }));
}

async function requirementCounts(db: pg.Pool, where: string, params: unknown[]): Promise<RequirementRow[]> {
  const result = await db.query<RequirementRow>(
    `SELECT job_id, competency_id, competency_name, competency_type FROM mv_job_competency WHERE ${where}`,
    params,
  );
  return result.rows;
}

async function textRequirementRows(db: pg.Pool, where: string, params: unknown[]): Promise<TextRequirementRow[]> {
  const result = await db.query<JobTextRow>(
    `SELECT m.job_id, j.title || ' ' || j.description AS text
       FROM (SELECT * FROM mv_classified_job WHERE ${where}) m
       JOIN job j ON j.id = m.job_id`,
    params,
  );
  return result.rows.flatMap((row) => textConcepts(row.text).map((name) => ({ job_id: row.job_id, name })));
}

/** RN-19: competencias indispensables en más del 50% de las ofertas del período. */
export async function wildcardProfile(db: pg.Pool, filter: StatsFilter, sector: Sector): Promise<WildcardProfile> {
  const { where, params } = buildFilters(filter, sector);
  const total = await sampleSize(db, where, params);
  const insufficientData = isInsufficient(total, THRESHOLDS.minSample);
  const roleRows = insufficientData ? [] : (await db.query<RoleCountRow>(
    `SELECT profile, count(*) AS jobs FROM mv_classified_job WHERE ${where} GROUP BY profile`, params,
  )).rows;
  const topRoles = insufficientData ? [] : buildTopRoles(roleRows, total, sector);
  const rows = insufficientData ? [] : await competencyCounts(db, where, params);
  const [requirementRows, textRows] = insufficientData
    ? [[], []]
    : await Promise.all([requirementCounts(db, where, params), textRequirementRows(db, where, params)]);
  const mergedRequirementRows = mergeTextConceptCounts(requirementRows, textRows);
  const topRequirements = mergedRequirementRows
    .map((item) => {
      const textConceptIndex = TEXT_CONCEPTS.findIndex((concept) => concept.name === item.name);
      return {
        competency: { id: item.group === "concept" ? (textConceptIndex >= 0 ? -(100 + textConceptIndex) : -(CONCEPTS.findIndex((c) => c.name === item.name) + 1)) : item.id, name: item.name, type: "technology" as const },
        jobs: item.jobs.size,
        share: total === 0 ? 0 : item.jobs.size / total,
        group: item.group,
        coveredBy: item.group === "technology" ? [item.name] : [...new Set([...(CONCEPT_COVERED_BY[item.name] ?? []), ...item.variants, ...coveredByForConcept(item.name, [])])],
      };
    })
    .sort((a, b) => b.share - a.share || a.competency.name.localeCompare(b.competency.name))
    .slice(0, 20);
  const all = rows
    .map((r) => ({ competency: ref(r), jobs: Number(r.jobs), share: Number(r.jobs) / total, requiredJobs: Number(r.required_jobs) }))
    .sort((a, b) => b.share - a.share);
  // Para "lo indispensable" (núcleo): solo las que se piden como requisito.
  const allRequired = rows
    .map((r) => ({ competency: ref(r), jobs: Number(r.required_jobs), share: Number(r.required_jobs) / total }))
    .sort((a, b) => b.share - a.share);
  const items = all.filter((i) => i.share > THRESHOLDS.wildcard);
  const sum = (f: (r: CountRow) => number) => (total === 0 ? 0 : rows.reduce((a, r) => a + f(r), 0) / total);
  const avgRequired = sum((r) => Number(r.required_jobs));
  const avgNice = sum((r) => Number(r.jobs) - Number(r.required_jobs));
  const nice = rows
    .map((r) => ({ competency: ref(r), jobs: Number(r.jobs) - Number(r.required_jobs), share: (Number(r.jobs) - Number(r.required_jobs)) / total }))
    .filter((i) => i.jobs > 0)
    .sort((a, b) => b.share - a.share)
    .slice(0, 8);
  const techShares = new Map(
    rows.filter((r) => r.competency_type === "technology").map((r) => [r.competency_name, {
      name: r.competency_name,
      requiredShare: total === 0 ? 0 : Number(r.required_jobs) / total,
      niceShare: total === 0 ? 0 : (Number(r.jobs) - Number(r.required_jobs)) / total,
    }] as const),
  );
  const certifications = recommendCertifications(techShares);
  const core = allRequired.filter((i) => i.competency.type === "technology").slice(0, 5);
  return {
    sampleSize: total, insufficientData, days: filter.days, threshold: THRESHOLDS.wildcard, items, topItems: all.slice(0, 12), topRequirements, topRoles,
    topByType: {
      technology: all.filter((i) => i.competency.type === "technology").slice(0, 15),
      soft_skill: all.filter((i) => i.competency.type === "soft_skill").slice(0, 8),
      certification: all.filter((i) => i.competency.type === "certification").slice(0, 5),
      evidence: all.filter((i) => i.competency.type === "evidence").slice(0, 8),
    },
    expectations: { avgRequired: Math.round(avgRequired * 10) / 10, avgNice: Math.round(avgNice * 10) / 10, core, nice, certifications },
  };
}

/** RF-07 y RF-09: las competencias más pedidas, con su sueldo promedio en USD. */
export async function ranking(db: pg.Pool, filter: StatsFilter, limit: number, sector: Sector): Promise<Ranking> {
  const { where, params } = buildFilters(filter, sector);
  const total = await sampleSize(db, where, params);
  const insufficientData = isInsufficient(total, THRESHOLDS.minSample);
  const rows = insufficientData ? [] : await competencyCounts(db, where, params);
  const items = rows
    .map((r) => ({
      competency: ref(r),
      jobs: Number(r.jobs),
      share: Number(r.jobs) / total,
      requiredJobs: Number(r.required_jobs),
      avgSalaryUsd: r.avg_salary === null ? null : Math.round(Number(r.avg_salary)),
      salarySample: Number(r.salary_sample),
    }))
    .sort((a, b) => b.jobs - a.jobs)
    .slice(0, limit);
  return { sampleSize: total, insufficientData, days: filter.days, items };
}

/** RF-09: cuántas ofertas por mes piden la competencia, sobre el total del mes. */
export async function trend(db: pg.Pool, competencyId: number, filter: StatsFilter, sector: Sector): Promise<Trend | null> {
  const competency = await db.query<{ id: number; name: string; type: CompetencyType }>(
    "SELECT id, name, type FROM competency WHERE id = $1 AND is_approved",
    [competencyId],
  );
  const c = competency.rows[0];
  if (c === undefined) return null;
  const { where, params } = buildFilters(filter, sector, 2);
  const result = await db.query<{ month: string; jobs: string; total_jobs: string }>(
    `SELECT to_char(date_trunc('month', published_at), 'YYYY-MM') AS month,
            count(*) FILTER (WHERE EXISTS (
              SELECT 1 FROM mv_job_competency m WHERE m.job_id = j.job_id AND m.competency_id = $1)) AS jobs,
            count(*) AS total_jobs
       FROM mv_classified_job j WHERE ${where}
      GROUP BY 1 ORDER BY 1`,
    [competencyId, ...params],
  );
  return {
    competency: c,
    points: result.rows.map((r) => ({
      month: r.month,
      jobs: Number(r.jobs),
      totalJobs: Number(r.total_jobs),
      share: Number(r.total_jobs) === 0 ? 0 : Number(r.jobs) / Number(r.total_jobs),
    })),
  };
}

export async function dataStatus(db: pg.Pool, sector: Sector): Promise<DataStatus> {
  const [counts, sources] = await Promise.all([
    db.query<{ classified: string; pending: string }>(
      `SELECT count(*) FILTER (WHERE classification_status = 'classified') AS classified,
              count(*) FILTER (WHERE classification_status = 'pending') AS pending
         FROM job WHERE is_active AND sector = $1`,
      [sector],
    ),
    db.query<{ slug: SourceSlug; name: string; last: Date | null }>(
      `SELECT s.slug, s.name, max(r.finished_at) FILTER (WHERE r.status = 'succeeded') AS last
         FROM source s LEFT JOIN import_run r ON r.source_id = s.id
        WHERE s.is_active GROUP BY s.id ORDER BY s.id`,
    ),
  ]);
  return {
    classifiedJobs: Number(counts.rows[0]?.classified ?? 0),
    pendingJobs: Number(counts.rows[0]?.pending ?? 0),
    sources: sources.rows.map((s) => ({ slug: s.slug, name: s.name, lastImportAt: s.last?.toISOString() ?? null })),
  };
}

/** Recalcula las vistas sin bloquear las lecturas del panel. */
export async function refreshAnalytics(db: pg.Pool): Promise<void> {
  // La segunda vista hace join con la primera: se refresca después para no mezclar fotos.
  await db.query("REFRESH MATERIALIZED VIEW CONCURRENTLY mv_classified_job");
  await db.query("REFRESH MATERIALIZED VIEW CONCURRENTLY mv_job_competency");
}
