import { spawnSync } from "node:child_process";
import { join } from "node:path";
import { createPool } from "../../db/pool.ts";
import { refreshAnalytics } from "../analytics/repository.ts";
import { loadMatchers } from "./enrich.ts";
import type { TechMatcher } from "./enrich.ts";
import { adminProfileFor, saveLight, techKinds } from "./light.ts";
import { applyTitleRoleRules, countPending, pendingJobs } from "./repository.ts";

// `npm run classify:light`: clasifica TODAS las ofertas pendientes sin LLM.
// IT usa el modelo de ML propio; Administración usa una regla simple por título.
interface Prediction { id: number; profile: string; confidence: number; isItProbability: number }

const classifierDir = join(import.meta.dirname, "..", "..", "..", "..", "..", "services", "classifier");
const python = process.env["PYTHON_BIN"] ?? (process.platform === "win32" ? join(classifierDir, ".venv", "Scripts", "python.exe") : "python");
const NOT_IT_BELOW = 0.3; // por debajo de esta probabilidad de ser IT, el rol queda "other"

const pool = createPool();
try {
  const [itMatchers, adminMatchers] = await Promise.all([
    loadMatchers(pool, "it"),
    loadMatchers(pool, "admin"),
  ]);
  const total = await countPending(pool);
  console.log(`Clasificación liviana de ${total} ofertas pendientes...`);
  let done = 0;
  while (done < total) {
    const batch = await pendingJobs(pool, 200);
    if (batch.length === 0) break;

    const itJobs = batch.filter((job) => job.sector === "it");
    const predictions = new Map<number, Prediction>();
    if (itJobs.length > 0) {
      const run = spawnSync(python, ["-m", "ml.predict_batch"], {
        cwd: classifierDir,
        input: JSON.stringify(itJobs.map(({ id, title, description }) => ({ id, title, description }))),
        encoding: "utf8",
        maxBuffer: 64 * 1024 * 1024,
      });
      if (run.status !== 0) throw new Error(`El modelo de ML falló: ${run.stderr.slice(0, 300)}`);
      for (const prediction of JSON.parse(run.stdout) as Prediction[]) predictions.set(prediction.id, prediction);
    }

    for (const job of batch) {
      let profile: string;
      let matchers: TechMatcher[];
      if (job.sector === "admin") {
        profile = adminProfileFor(job.title);
        matchers = adminMatchers;
      } else {
        const prediction = predictions.get(job.id);
        profile = prediction === undefined || prediction.isItProbability < NOT_IT_BELOW ? "other" : prediction.profile;
        matchers = itMatchers;
      }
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
