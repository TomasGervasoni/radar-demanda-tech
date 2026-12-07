import type pg from "pg";
import { z } from "zod";
import path from "node:path";
import fs from "node:fs";
import type { Status, StatusCheck, AiUsage } from "@radar/shared";

const UsageLineSchema = z.object({
  ts: z.string(),
  tool: z.enum(["gemini", "codex"]),
  tokens: z.number(),
});

const OllamaPsSchema = z.object({
  models: z.array(
    z.object({
      name: z.string(),
      size_vram: z.number(),
    }),
  ).default([]),
});

/** Lee el uso de IAs desde el archivo de logs de JSONL. */
export function readUsage(file: string, today: string, env: NodeJS.ProcessEnv): AiUsage[] {
  const usageMap: Record<string, { tasksToday: number; tokensToday: number }> = {
    gemini: { tasksToday: 0, tokensToday: 0 },
    codex: { tasksToday: 0, tokensToday: 0 },
  };

  try {
    if (fs.existsSync(file)) {
      const content = fs.readFileSync(file, "utf8");
      const lines = content.split("\n");
      for (const line of lines) {
        const trimmed = line.trim();
        if (trimmed === "") continue;
        try {
          const json = JSON.parse(trimmed);
          const parsed = UsageLineSchema.safeParse(json);
          if (parsed.success) {
            const item = parsed.data;
            const itemDate = new Date(item.ts).toLocaleDateString("sv");
            if (itemDate === today) {
              if (usageMap[item.tool]) {
                usageMap[item.tool]!.tasksToday += 1;
                usageMap[item.tool]!.tokensToday += item.tokens;
              }
            }
          }
        } catch {
          // Ignorar líneas inválidas
        }
      }
    }
  } catch {
    // Ignorar error de lectura
  }

  const geminiLimitRaw = Number(env["GEMINI_DAILY_TASKS_LIMIT"]);
  const codexLimitRaw = Number(env["CODEX_DAILY_TASKS_LIMIT"]);

  const geminiLimit = Number.isInteger(geminiLimitRaw) && geminiLimitRaw > 0 ? geminiLimitRaw : null;
  const codexLimit = Number.isInteger(codexLimitRaw) && codexLimitRaw > 0 ? codexLimitRaw : null;

  return [
    {
      tool: "gemini",
      tasksToday: usageMap["gemini"]!.tasksToday,
      tokensToday: usageMap["gemini"]!.tokensToday,
      limitTasks: geminiLimit,
    },
    {
      tool: "codex",
      tasksToday: usageMap["codex"]!.tasksToday,
      tokensToday: usageMap["codex"]!.tokensToday,
      limitTasks: codexLimit,
    },
  ];
}

async function checkServiceWithTimeout(
  name: string,
  fn: () => Promise<{ ok: boolean; detail: string }>,
): Promise<StatusCheck> {
  try {
    const timeoutPromise = new Promise<{ ok: boolean; detail: string }>((_, reject) =>
      setTimeout(() => reject(new Error("Timeout (2s)")), 2000),
    );
    return { name, ...(await Promise.race([fn(), timeoutPromise])) };
  } catch (error) {
    return {
      name,
      ok: false,
      detail: error instanceof Error ? error.message : String(error),
    };
  }
}

async function fetchCheck(name: string, url: string, validate?: (text: string) => boolean): Promise<StatusCheck> {
  return checkServiceWithTimeout(name, async () => {
    const signal = AbortSignal.timeout(2000);
    const res = await fetch(url, { signal });
    const text = await res.text();
    const ok = res.ok && (validate ? validate(text) : true);
    return {
      name,
      ok,
      detail: ok ? "en línea" : (!res.ok ? `HTTP ${res.status}` : (text || "respuesta inválida")),
    };
  });
}

/** Recopila el estado completo del sistema. */
export async function collectStatus(db: pg.Pool): Promise<Status> {
  const services: StatusCheck[] = [];

  // 1. Base de datos
  services.push(
    await checkServiceWithTimeout("Base de datos", async () => {
      await db.query("SELECT 1");
      return { name: "Base de datos", ok: true, detail: "en línea" };
    }),
  );

  // 2. API
  services.push({ name: "API", ok: true, detail: "respondiendo" });

  // 3. Web
  services.push(await fetchCheck("Web", "http://localhost:3001/"));

  // 4. Clasificador
  const classifierUrl = process.env["CLASSIFIER_URL"] ?? "http://localhost:8000";
  services.push(await fetchCheck("Clasificador", `${classifierUrl}/health`));

  // 5. Ollama
  services.push(await fetchCheck("Ollama", "http://localhost:11434/api/tags"));

  // 6. Metro (app móvil)
  services.push(
    await fetchCheck("Metro (app móvil)", "http://localhost:8081/status", (text) => text.includes("running")),
  );

  // Jobs count query
  let jobsData = { total: 0, classified: 0, pending: 0, needsReview: 0, classifiedLastHour: 0 };
  try {
    const jobResult = await db.query<{
      total: string;
      classified: string;
      pending: string;
      needs_review: string;
      classified_last_hour: string;
    }>(
      `SELECT
         count(*) AS total,
         count(*) FILTER (WHERE classification_status = 'classified') AS classified,
         count(*) FILTER (WHERE classification_status = 'pending') AS pending,
         count(*) FILTER (WHERE classification_status = 'needs_review') AS needs_review,
         count(*) FILTER (WHERE classified_at > now() - interval '1 hour') AS classified_last_hour
       FROM job`,
    );
    const row = jobResult.rows[0];
    if (row !== undefined) {
      jobsData = {
        total: Number(row.total),
        classified: Number(row.classified),
        pending: Number(row.pending),
        needsReview: Number(row.needs_review),
        classifiedLastHour: Number(row.classified_last_hour),
      };
    }
  } catch {
    // Si falla la consulta de jobs, se queda en ceros
  }

  // Ollama ps
  let ollamaInfo: { model: string | null; vramMb: number | null } = { model: null, vramMb: null };
  try {
    const res = await fetch("http://localhost:11434/api/ps", { signal: AbortSignal.timeout(2000) });
    if (res.ok) {
      const json = await res.json();
      const parsed = OllamaPsSchema.safeParse(json);
      if (parsed.success && parsed.data.models.length > 0 && parsed.data.models[0] !== undefined) {
        const m = parsed.data.models[0];
        ollamaInfo = {
          model: m.name,
          vramMb: Math.round(m.size_vram / 1048576),
        };
      }
    }
  } catch {
    // Ignorar error de ollama ps
  }

  // Usage
  const usageFile = path.resolve(import.meta.dirname, "../../../../../data/logs/ia-usage.jsonl");
  const today = new Date().toLocaleDateString("sv");
  const usage = readUsage(usageFile, today, process.env);

  return {
    checkedAt: new Date().toISOString(),
    services,
    jobs: jobsData,
    ollama: ollamaInfo,
    usage,
    claudeUsageUrl: "https://claude.ai/settings/usage",
  };
}
