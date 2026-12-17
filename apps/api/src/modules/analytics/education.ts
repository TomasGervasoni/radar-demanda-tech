import type pg from "pg";
import { THRESHOLDS } from "@radar/shared";
import type { EducationReport, Sector, StatsFilter } from "@radar/shared";
import { CERTIFICATION_CATALOG } from "./certifications.ts";
import { buildFilters, isInsufficient } from "./filters.ts";

/**
 * Formación pedida en las ofertas. Se detecta con expresiones regulares sobre la descripción
 * (español e inglés): es una detección aproximada, no una lectura perfecta de cada oferta.
 */
interface Leaf { id: string; label: string; re: string }
interface Branch { id: string; label: string; type: "grado" | "tecnica" | "curso"; re: string; children: Leaf[] }

const TREE: readonly Branch[] = [
  {
    id: "grado", label: "Carrera de grado", type: "grado",
    re: "(bachelor|licenciatura|grado universitario|university degree|título universitario|degree in|ingenier[ií]a en|ingeniero en|computer science|engineering degree)",
    children: [
      { id: "software", label: "Ingeniería en software", re: "(ingenier[ií]a en software|software engineering (degree|bachelor)|bachelor.{0,40}software engineering)" },
      { id: "sistemas", label: "Ingeniería en sistemas", re: "(ingenier[ií]a en sistemas|systems engineering|information systems|sistemas de (la )?informaci[oó]n)" },
      { id: "informatica", label: "Informática", re: "(inform[aá]tica|information technology (degree|bachelor)|degree in (it|information technology))" },
      { id: "computacion", label: "Computación", re: "(computaci[oó]n|computer science|computer engineering|ciencias de la computaci[oó]n)" },
    ],
  },
  {
    id: "tecnica", label: "Tecnicatura terciaria", type: "tecnica",
    re: "(tecnicatura|t[eé]cnico (superior|universitario)|associate degree|technical degree|diplomatura|bootcamp)",
    children: [
      { id: "ia", label: "Inteligencia artificial", re: "(tecnicatura en (ia|inteligencia artificial)|(ai|artificial intelligence|machine learning) (diploma|associate|technical degree))" },
      { id: "datos", label: "Análisis de datos", re: "(tecnicatura en (an[aá]lisis de datos|ciencia de datos)|data (analytics|science) (diploma|associate|technical degree))" },
      { id: "analisis-sistemas", label: "Análisis de sistemas", re: "(an[aá]lisis de sistemas|systems analyst)" },
    ],
  },
  {
    id: "curso", label: "Máster / curso certificado", type: "curso",
    re: "(m[aá]ster|master'?s|maestr[ií]a|posgrado|postgrad|certified|certificaci[oó]n|certification)",
    children: [
      { id: "aws", label: "AWS", re: "(aws (certified|certification|solutions architect|cloud practitioner)|certificaci[oó]n aws)" },
      { id: "gcp", label: "Google Cloud", re: "(google cloud (certified|certification|professional)|gcp (certified|certification)|professional cloud)" },
      { id: "azure", label: "Azure", re: "(azure (certified|certification)|az-[0-9]{3})" },
      { id: "master", label: "Máster / maestría", re: "(m[aá]ster|master'?s degree|maestr[ií]a|posgrado|postgrad)" },
    ],
  },
];

interface ComboDef {
  id: string; type: "grado" | "tecnica" | "curso"; title: string; eduRe: string; eduLabel: string; cert: string; rationale: string;
}

const COMBOS: readonly ComboDef[] = [
  { id: "soft-gcp", type: "grado", title: "Grado en software + Google Cloud certificado", eduRe: "(ingenier[ií]a en software|software engineering|computer science|computaci[oó]n|inform[aá]tica)", eduLabel: "grado en software / computación", cert: "Google Cloud Digital Leader", rationale: "El grado avala las bases (algoritmos, estructuras, arquitectura) y la certificación demuestra que sabés llevarlas a la nube." },
  { id: "sist-aws", type: "grado", title: "Ingeniería en sistemas + AWS certificado", eduRe: "(ingenier[ií]a en sistemas|systems engineering|information systems|sistemas de (la )?informaci[oó]n)", eduLabel: "ingeniería en sistemas", cert: "AWS Certified Solutions Architect – Associate", rationale: "Sistemas da la visión de conjunto y AWS la herramienta más pedida para desplegar." },
  { id: "comp-k8s", type: "grado", title: "Computación + Kubernetes (CKA)", eduRe: "(computaci[oó]n|computer science|computer engineering)", eduLabel: "computación", cert: "Certified Kubernetes Administrator (CKA)", rationale: "Una base sólida en computación hace que operar contenedores en producción sea creíble para roles senior." },
  { id: "datos-pbi", type: "tecnica", title: "Tecnicatura en análisis de datos + Power BI certificado", eduRe: "(an[aá]lisis de datos|ciencia de datos|data (analytics|science)|tecnicatura)", eduLabel: "tecnicatura en datos", cert: "Microsoft Power BI Data Analyst (PL-300)", rationale: "La tecnicatura da la base práctica y Power BI es la herramienta de reportes que más se pide." },
  { id: "ia-py", type: "tecnica", title: "Tecnicatura en IA + Python certificado", eduRe: "(inteligencia artificial|machine learning|artificial intelligence|tecnicatura)", eduLabel: "tecnicatura en IA", cert: "PCEP – Certified Entry-Level Python Programmer", rationale: "Python es el lenguaje de base de casi todo el trabajo en IA; la certificación acredita lo básico." },
  { id: "sis-scrum", type: "tecnica", title: "Tecnicatura en análisis de sistemas + Scrum", eduRe: "(an[aá]lisis de sistemas|systems analyst|tecnicatura)", eduLabel: "tecnicatura en análisis de sistemas", cert: "Scrum.org Professional Scrum Master I (PSM I)", rationale: "Un analista que además domina la forma de trabajar ágil encaja en equipos de desarrollo desde el inicio." },
  { id: "curso-tf", type: "curso", title: "Curso certificado en Terraform / CI-CD", eduRe: "(certified|certificaci[oó]n|certification|m[aá]ster)", eduLabel: "curso certificado", cert: "HashiCorp Terraform Associate", rationale: "Infraestructura como código es un diferencial claro para pasar de junior a roles de DevOps." },
];

export async function educationReport(db: pg.Pool, filter: StatsFilter, sector: Sector): Promise<EducationReport> {
  const { where, params } = buildFilters(filter, sector);
  const base = `(SELECT m.*, j.description FROM mv_classified_job m JOIN job j ON j.id = m.job_id) x`;
  const totalRes = await db.query<{ n: string }>(`SELECT count(*) AS n FROM ${base} WHERE ${where}`, params);
  const total = Number(totalRes.rows[0]?.n ?? 0);
  const insufficientData = isInsufficient(total, THRESHOLDS.minSample);
  const count = async (cond: string, extra: unknown[]): Promise<number> => {
    const r = await db.query<{ n: string }>(
      `SELECT count(*) AS n FROM ${base} WHERE ${where} AND ${cond}`,
      [...params, ...extra],
    );
    return Number(r.rows[0]?.n ?? 0);
  };
  const next = params.length + 1;
  const share = (n: number) => (total === 0 ? 0 : n / total);

  const tree = insufficientData
    ? []
    : await Promise.all(
        TREE.map(async (b) => {
          const jobs = await count(`description ~* $${next}`, [b.re]);
          const children = await Promise.all(
            b.children.map(async (c) => {
              const n = await count(`description ~* $${next}`, [c.re]);
              return { id: c.id, label: c.label, jobs: n, share: share(n) };
            }),
          );
          return { id: b.id, label: b.label, type: b.type, jobs, share: share(jobs), children };
        }),
      );
  const anyRe = TREE.map((b) => b.re).join("|");
  const none = insufficientData ? 0 : total - (await count(`description ~* $${next}`, [anyRe]));

  const combos = insufficientData
    ? []
    : await Promise.all(
        COMBOS.map(async (c) => {
          const cert = CERTIFICATION_CATALOG.find((x) => x.name === c.cert);
          const covers = cert === undefined ? [] : [...cert.covers];
          const certAt = (n: number) => `EXISTS (SELECT 1 FROM mv_job_competency k WHERE k.job_id = x.job_id AND k.competency_name = ANY($${n}::text[]))`;
          const [eduJobs, certJobs, bothJobs] = await Promise.all([
            count(`description ~* $${next}`, [c.eduRe]),
            count(certAt(next), [covers]),
            count(`description ~* $${next} AND ${certAt(next + 1)}`, [c.eduRe, covers]),
          ]);
          return {
            id: c.id, type: c.type, title: c.title, education: c.eduLabel, certification: c.cert, covers,
            eduJobs, certJobs, bothJobs,
            evidence: `De ${total} ofertas: ${eduJobs} mencionan ${c.eduLabel}, ${certJobs} piden alguna tecnología que cubre esta certificación (${covers.join(", ")}) y ${bothJobs} piden ambas cosas.`,
            rationale: c.rationale,
          };
        }),
      );

  return {
    sampleSize: total,
    insufficientData,
    tree,
    noMention: { jobs: none, share: share(none) },
    combos: combos.sort((a, b) => b.bothJobs - a.bothJobs),
    keys: await careerKeys(db, filter, sector),
  };
}

/** Bases que aparecen como indispensables tanto en ofertas junior como senior: las que "avalan" tareas de más seniority. */
async function careerKeys(db: pg.Pool, filter: StatsFilter, sector: Sector): Promise<EducationReport["keys"]> {
  const shares = async (level: "junior" | "senior") => {
    const { where, params } = buildFilters({ ...filter, seniority: level }, sector);
    const tot = Number((await db.query<{ n: string }>(`SELECT count(*) AS n FROM mv_classified_job WHERE ${where}`, params)).rows[0]?.n ?? 0);
    const rows = await db.query<{ id: number; name: string; type: "technology"; n: string }>(
      `SELECT competency_id AS id, competency_name AS name, competency_type AS type, count(*) FILTER (WHERE is_required) AS n
         FROM mv_job_competency WHERE ${where} AND competency_type = 'technology' GROUP BY 1, 2, 3`,
      params,
    );
    return { tot, map: new Map(rows.rows.map((r) => [r.id, { ref: { id: r.id, name: r.name, type: r.type }, n: Number(r.n) }])) };
  };
  const [j, s] = await Promise.all([shares("junior"), shares("senior")]);
  const sharedBases = [...j.map.entries()]
    .flatMap(([id, jr]) => {
      const sr = s.map.get(id);
      if (sr === undefined || j.tot === 0 || s.tot === 0) return [];
      const jShare = jr.n / j.tot;
      const sShare = sr.n / s.tot;
      return jShare >= 0.1 && sShare >= 0.1 ? [{ competency: jr.ref, jobs: jr.n + sr.n, share: Math.min(jShare, sShare) }] : [];
    })
    .sort((a, b) => b.share - a.share)
    .slice(0, 8);
  return {
    sharedBases,
    interpretation: [
      "Quien recién entra y ya domina las bases que se repiten desde junior hasta senior (las de arriba) puede postularse a tareas de más seniority: son las mismas que usa un senior todos los días.",
      "Respaldá esas bases con proyectos propios publicados y una certificación gratuita o barata: valen más que una lista larga de tecnologías.",
      "En la entrevista técnica suelen evaluar fundamentos y resolución de problemas; las tecnologías extra de la oferta casi siempre son deseables.",
    ],
  };
}
