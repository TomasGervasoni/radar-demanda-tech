import type pg from "pg";
import { JobInputSchema } from "@radar/shared";
import { GETONBOARD_CATEGORIES, GetOnBoardPageSchema, pageUrl, parseRawJob, toJobInput } from "./sources/getonboard.ts";
import { closeUnseenJobs, finishImportRun, getSourceId, startImportRun, upsertJob } from "./repository.ts";
import type { RunCounts } from "./repository.ts";

const USER_AGENT = "RadarDemandaTech/0.1 (proyecto de portfolio)";
const PAUSE_BETWEEN_PAGES_MS = 500;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

async function fetchJson(url: string): Promise<unknown> {
  const response = await fetch(url, { headers: { "User-Agent": USER_AGENT, Accept: "application/json" } });
  if (!response.ok) throw new Error(`HTTP ${response.status} en ${url}`);
  return response.json();
}

/**
 * Importa todas las categorías tech de Get on Board y registra la ejecución (RF-01, RF-02).
 * Una oferta inválida no corta la corrida: se cuenta como error y se sigue.
 */
export async function importGetOnBoard(db: pg.Pool, log: (msg: string) => void = console.log): Promise<RunCounts> {
  const sourceId = await getSourceId(db, "getonboard");
  const run = await startImportRun(db, sourceId);
  const counts: RunCounts = { newCount: 0, updatedCount: 0, errorCount: 0 };
  const seen = new Set<string>();
  log(`Get on Board: ejecución #${run.id} iniciada.`);

  try {
    for (const category of GETONBOARD_CATEGORIES) {
      let page = 1;
      let totalPages = 1;
      do {
        const body = GetOnBoardPageSchema.parse(await fetchJson(pageUrl(category, page)));
        totalPages = body.meta.total_pages;
        for (const raw of body.data) {
          const parsed = parseRawJob(raw);
          const job = parsed === null ? null : JobInputSchema.safeParse(toJobInput(parsed));
          if (job === null || !job.success) {
            counts.errorCount++;
            continue;
          }
          if (seen.has(job.data.externalId)) continue; // la misma oferta puede estar en dos categorías
          seen.add(job.data.externalId);
          const outcome = await upsertJob(db, sourceId, job.data);
          if (outcome === "new") counts.newCount++;
          else counts.updatedCount++;
        }
        log(`  ${category}: página ${page} de ${totalPages} · ${counts.newCount} nuevas, ${counts.updatedCount} actualizadas, ${counts.errorCount} con error`);
        page++;
        await sleep(PAUSE_BETWEEN_PAGES_MS);
      } while (page <= totalPages);
    }
    const closed = await closeUnseenJobs(db, sourceId, run.startedAt);
    await finishImportRun(db, run.id, "succeeded", counts, null);
    log(`Get on Board: listo. ${seen.size} ofertas vigentes, ${closed} cerradas.`);
    return counts;
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    await finishImportRun(db, run.id, "failed", counts, message);
    log(`Get on Board: falló (${message}). Quedó registrado en import_run #${run.id}.`);
    throw error;
  }
}
