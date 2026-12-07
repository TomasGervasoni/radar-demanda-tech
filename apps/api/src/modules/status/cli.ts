import { createPool } from "../../db/pool.ts";
import { collectStatus } from "./collect.ts";

const pool = createPool();

try {
  const status = await collectStatus(pool);

  for (const service of status.services) {
    const dot = service.ok ? "\x1b[32m●\x1b[0m" : "\x1b[31m●\x1b[0m";
    console.log(`${dot} ${service.name}: ${service.detail}`);
  }

  const percentage = status.jobs.total > 0 ? Math.round((status.jobs.classified / status.jobs.total) * 100) : 0;
  console.log(
    `Ofertas: clasificadas ${status.jobs.classified} de ${status.jobs.total} (${percentage}%), ${status.jobs.pending} pendientes, ${status.jobs.classifiedLastHour} por hora`,
  );

  for (const usage of status.usage) {
    const label = usage.tool === "gemini" ? "Gemini" : "Codex";
    const tasksPart = usage.limitTasks !== null ? `${usage.tasksToday} de ${usage.limitTasks} tareas` : `${usage.tasksToday} tareas`;
    console.log(`${label}: ${tasksPart}, ${usage.tokensToday} tokens hoy`);
  }

  console.log(`Claude: ver ${status.claudeUsageUrl}`);
} finally {
  await pool.end();
}
