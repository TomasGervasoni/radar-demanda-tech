import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { createPool } from "../../db/pool.ts";
import { refreshAnalytics } from "../analytics/repository.ts";
import { loadMatchers } from "./enrich.ts";
import { saveLight, techKinds } from "./light.ts";
import { applyTitleRoleRules, countPending, pendingJobs } from "./repository.ts";

// `npm run classify:light`: clasifica TODAS las ofertas pendientes sin LLM (modelo de ML + catálogo por texto).
// No usa GPU ni internet más que la base: corre en GitHub Actions. Requiere haber entrenado el modelo (`npm run ml:train`).
interface Prediction { id: number; profile: string; confidence: number; isItProbability: number }

const classifierDir = join(import.meta.dirname, "..", "..", "..", "..", "..", "services", "classifier");
const python = process.env["PYTHON_BIN"] ?? (process.platform === "win32" ? join(classifierDir, ".venv", "Scripts", "python.exe") : "python");
const NOT_IT_BELOW = 0.3; // por debajo de esta probabilidad de ser IT, el rol queda "other"

const pool = createPool();
try {
  const matchers = await loadMatchers(pool);
  const total = await countPending(pool);
  console.log(`Clasificación liviana de ${total} ofertas pendientes...`);
  let done = 0;
  while (done < total) {
    const batch = await pendingJobs(pool, 200);
    if (batch.length === 0) break;
    const run = spawnSync(python, ["-m", "ml.predict_batch"], { cwd: classifierDir, input: JSON.stringify(batch), encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
    if (run.status !== 0) throw new Error(`El modelo de ML falló: ${run.stderr.slice(0, 300)}`);
    const predictions = new Map((JSON.parse(run.stdout) as Prediction[]).map((p) => [p.id, p]));
    for (const job of batch) {
      const p = predictions.get(job.id);
      const profile = p === undefined || p.isItProbability < NOT_IT_BELOW ? "other" : p.profile;
      await saveLight(pool, job.id, profile, techKinds(job.title, job.description, matchers));
      done++;
    }
    console.log(`  ${done} de ${total}`);
  }
  await applyTitleRoleRules(pool);
  await refreshAnalytics(pool);
  console.log(`Listo: ${done} ofertas clasificadas por reglas.`);
} finally {
  await pool.end();
}
