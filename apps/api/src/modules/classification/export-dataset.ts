import { mkdirSync, writeFileSync } from "node:fs";
import { createPool } from "../../db/pool.ts";

// `npm run ml:export`: vuelca las ofertas de IT ya clasificadas a data/ml/dataset.jsonl (una por línea) para
// entrenar el modelo propio. Etiquetas: `profile` (rol que dejó la IA) e `isIt` (si la oferta entra al cálculo de IT).
const pool = createPool();
try {
  const rows = await pool.query<{ id: number; title: string; description: string; profile: string; is_it: boolean }>(
    `SELECT j.id, j.title, left(j.description, 3000) AS description, p.slug AS profile,
            (m.job_id IS NOT NULL) AS is_it
       FROM job j JOIN profile p ON p.id = j.profile_id
       LEFT JOIN mv_classified_job m ON m.job_id = j.id
      WHERE j.classification_status = 'classified' AND j.sector = 'it' ORDER BY j.id`,
  );
  mkdirSync("../../data/ml", { recursive: true });
  const lines = rows.rows.map((r) =>
    JSON.stringify({ id: r.id, title: r.title, description: r.description, profile: r.profile, isIt: r.is_it }),
  );
  writeFileSync("../../data/ml/dataset.jsonl", lines.join("\n") + "\n");
  console.log(`Exportadas ${rows.rows.length} ofertas de IT (${rows.rows.filter((r) => r.is_it).length} analizables para el cálculo de IT).`);
} finally {
  await pool.end();
}
