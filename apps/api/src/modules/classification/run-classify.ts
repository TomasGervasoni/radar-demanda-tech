import { createPool } from "../../db/pool.ts";
import { refreshAnalytics } from "../analytics/repository.ts";
import { classifyJob } from "./client.ts";
import { enrichJob, loadMatchers } from "./enrich.ts";
import { countPending, markNeedsReview, pendingJobs, saveClassification } from "./repository.ts";

// `npm run classify [-- cantidad]`: clasifica ofertas pendientes con el servicio en Python.
// Muestra progreso y tiempo restante estimado (visibilidad del estado del sistema).
const classifierUrl = process.env["CLASSIFIER_URL"] ?? "http://localhost:8000";
// Para no recalentar la GPU: tandas cortas y una pausa entre ellas (configurable por variable).
const batchSize = Number(process.env["CLASSIFY_BATCH_SIZE"] ?? 10);
const pauseSeconds = Number(process.env["CLASSIFY_PAUSE_SECONDS"] ?? 240);
const limit = Number(process.argv[2] ?? Number.MAX_SAFE_INTEGER);

const pool = createPool();
try {
  const matchers = await loadMatchers(pool);
  const total = Math.min(await countPending(pool), limit);
  console.log(`Clasificando ${total} ofertas con ${classifierUrl}...`);
  const started = Date.now();
  let done = 0;
  let failed = 0;
  while (done + failed < total) {
    const batch = await pendingJobs(pool, Math.min(batchSize, total - done - failed));
    if (batch.length === 0) break;
    for (const job of batch) {
      try {
        await saveClassification(pool, job.id, await classifyJob(classifierUrl, job.title, job.description));
        await enrichJob(pool, job.id, matchers); // suma las tecnologías aprobadas que la IA no extrajo
        done++;
      } catch (error) {
        failed++;
        await markNeedsReview(pool, job.id);
        console.log(`  #${job.id} queda para revisión: ${error instanceof Error ? error.message.slice(0, 160) : String(error)}`);
      }
      const n = done + failed;
      const secondsLeft = ((Date.now() - started) / 1000 / n) * (total - n);
      // Cada 25 ofertas se actualiza el panel, así los datos aparecen mientras se clasifica.
      if (n % 25 === 0) await refreshAnalytics(pool);
      console.log(`  ${n} de ${total} (${failed} para revisión) · faltan ~${Math.round(secondsLeft / 60)} min`);
    }
    if (done + failed < total) {
      console.log(`  pausa de ${pauseSeconds} s para que la GPU se enfríe`);
      await new Promise((resolve) => setTimeout(resolve, pauseSeconds * 1000));
    }
  }
  await refreshAnalytics(pool);
  console.log(`Listo: ${done} clasificadas, ${failed} para revisión.`);
} finally {
  await pool.end();
}
