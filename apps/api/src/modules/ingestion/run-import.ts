import { createPool } from "../../db/pool.ts";
import { refreshAnalytics } from "../analytics/repository.ts";
import { importSource } from "./import-source.ts";
import { fetchUsdRates, toMonthlyUsd } from "./exchange-rates.ts";
import { countRecentRuns, jobsPendingUsd, saveExchangeRates, setSalaryUsd } from "./repository.ts";
import type { SourceAdapter } from "./source-adapter.ts";
import { getOnBoardAdapter, getOnBoardAdminAdapter } from "./sources/getonboard.ts";
import { himalayasAdapter } from "./sources/himalayas.ts";
import { hnAdapter } from "./sources/hn.ts";
import { remotiveAdapter } from "./sources/remotive.ts";

const ADAPTERS: SourceAdapter[] = [
  getOnBoardAdapter,
  getOnBoardAdminAdapter,
  himalayasAdapter,
  remotiveAdapter,
  hnAdapter,
];

// `npm run import` corre todas las fuentes, o solo las pedidas: `npm run import -- hn remotive`.
// Cada fuente corre aparte: si una falla, las demás siguen (HU-01).
const requested = process.argv.slice(2);
const adapters = requested.length === 0 ? ADAPTERS : ADAPTERS.filter((a) => requested.includes(a.slug));

const pool = createPool();
const failed: string[] = [];
try {
  for (const adapter of adapters) {
    const recent = await countRecentRuns(pool, adapter.slug);
    if (recent.limit !== null && recent.count >= recent.limit) {
      console.log(`${adapter.slug}: se salta, ya se consultó ${recent.count} veces en 24 h (límite ${recent.limit}).`);
      continue;
    }
    try {
      await importSource(pool, adapter);
    } catch {
      failed.push(adapter.slug);
    }
  }
  // RN-14: cotizaciones del día y sueldos en USD mensual.
  try {
    const { date, rates } = await fetchUsdRates();
    await saveExchangeRates(pool, date, rates);
    const pending = await jobsPendingUsd(pool);
    for (const job of pending) {
      const usd = toMonthlyUsd(job, job.unitsPerUsd);
      if (usd !== null) await setSalaryUsd(pool, job.id, usd);
    }
    console.log(`Cotizaciones: ${Object.keys(rates).length} monedas; ${pending.length} sueldos convertidos a USD mensual.`);
  } catch (error) {
    failed.push("cotizaciones");
    console.log(`Cotizaciones: falló (${error instanceof Error ? error.message : String(error)}).`);
  }
  await refreshAnalytics(pool);
} finally {
  await pool.end();
}
if (failed.length > 0) {
  console.log(`Fuentes con error: ${failed.join(", ")}`);
  process.exitCode = 1;
}
