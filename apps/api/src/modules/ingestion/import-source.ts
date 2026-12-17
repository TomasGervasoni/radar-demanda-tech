import type pg from "pg";
import { JobInputSchema } from "@radar/shared";
import { closeUnseenJobs, finishImportRun, getSourceId, startImportRun, upsertJob } from "./repository.ts";
import type { RunCounts } from "./repository.ts";
import type { SourceAdapter } from "./source-adapter.ts";
import { looksNonIt } from "./non-it-filter.ts";

/**
 * Importa una fuente y registra la ejecución (RF-01, RF-02).
 * Una oferta inválida se cuenta como error y no corta la corrida.
 */
export async function importSource(
  db: pg.Pool,
  adapter: SourceAdapter,
  log: (msg: string) => void = console.log,
): Promise<RunCounts> {
  const sourceId = await getSourceId(db, adapter.slug);
  const run = await startImportRun(db, sourceId);
  const counts: RunCounts = { newCount: 0, updatedCount: 0, errorCount: 0 };
  const seen = new Set<string>();
  log(`${adapter.slug}: ejecución #${run.id} iniciada.`);

  try {
    let page = 0;
    for await (const rawJobs of adapter.fetchPages(log)) {
      page++;
      for (const raw of rawJobs) {
        const mapped = adapter.toJobInput(raw);
        if (mapped === null) continue; // no es válida o no aplica
        // En Administración los roles de ventas, marketing o RR. HH. son justamente los que se analizan.
        if (adapter.sector === "it" && adapter.slug !== "hn" && looksNonIt(mapped.title)) continue;
        const job = JobInputSchema.safeParse({ ...mapped, sector: adapter.sector });
        if (!job.success) {
          counts.errorCount++;
          continue;
        }
        if (seen.has(job.data.externalId)) continue;
        seen.add(job.data.externalId);
        if ((await upsertJob(db, sourceId, job.data)) === "new") counts.newCount++;
        else counts.updatedCount++;
      }
      log(`  ${adapter.slug}: página ${page} · ${counts.newCount} nuevas, ${counts.updatedCount} actualizadas, ${counts.errorCount} con error`);
    }
    // Protección: una fuente que responde "bien" pero sin ninguna oferta casi seguro está rota
    // (cambió el formato, bloqueo, etc.). Cerrar todo por eso borraría ofertas buenas.
    if (seen.size === 0) {
      throw new Error("la fuente no devolvió ninguna oferta; no se cierra nada por seguridad");
    }
    const closed = await closeUnseenJobs(db, sourceId, run.startedAt, adapter.sector);
    await finishImportRun(db, run.id, "succeeded", counts, null);
    log(`${adapter.slug}: listo. ${seen.size} ofertas vigentes, ${closed} cerradas.`);
    return counts;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await finishImportRun(db, run.id, "failed", counts, message);
    log(`${adapter.slug}: falló (${message}). Quedó registrado en import_run #${run.id}.`);
    throw error;
  }
}
