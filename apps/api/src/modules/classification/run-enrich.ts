import { createPool } from "../../db/pool.ts";
import { refreshAnalytics } from "../analytics/repository.ts";
import { applyTitleRoleRules } from "./repository.ts";
import { enrichJob, loadMatchers } from "./enrich.ts";

// `npm run enrich`: aplica el enriquecimiento a todas las ofertas ya clasificadas (se puede repetir sin duplicar).
const pool = createPool();
try {
  const matchers = await loadMatchers(pool);
  const jobs = await pool.query<{ id: number }>("SELECT id FROM job WHERE classification_status = 'classified' ORDER BY id");
  let added = 0;
  let touched = 0;
  for (const job of jobs.rows) {
    const n = await enrichJob(pool, job.id, matchers);
    added += n;
    if (n > 0) touched++;
  }
  await applyTitleRoleRules(pool);
  await refreshAnalytics(pool);
  console.log(`Enriquecidas ${touched} de ${jobs.rows.length} ofertas: ${added} tecnologías agregadas.`);
} finally {
  await pool.end();
}
