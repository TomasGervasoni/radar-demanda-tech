import { describe, expect, it } from "vitest";
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { readUsage } from "./collect.ts";

describe("readUsage", () => {
  it("devuelve 0 tareas y 0 tokens si el archivo no existe", () => {
    const nonExistent = path.join(os.tmpdir(), `non-existent-${Math.random()}.jsonl`);
    const today = "2026-06-06";
    const result = readUsage(nonExistent, today, {});
    expect(result).toEqual([
      { tool: "gemini", tasksToday: 0, tokensToday: 0, limitTasks: null },
      { tool: "codex", tasksToday: 0, tokensToday: 0, limitTasks: null },
    ]);
  });

  it("cuenta solo las líneas de la fecha today e ignora líneas inválidas", () => {
    const tmpFile = path.join(os.tmpdir(), `usage-${Math.random()}.jsonl`);
    const today = "2026-06-06";
    const otherDay = "2026-06-05";

    const lines = [
      JSON.stringify({ ts: `${today}T10:00:00.000Z`, tool: "gemini", tokens: 100 }),
      JSON.stringify({ ts: `${today}T11:00:00.000Z`, tool: "gemini", tokens: 200 }),
      JSON.stringify({ ts: `${otherDay}T10:00:00.000Z`, tool: "gemini", tokens: 999 }),
      "línea inválida JSON",
      JSON.stringify({ ts: `${today}T12:00:00.000Z`, tool: "codex", tokens: 50 }),
      JSON.stringify({ ts: `${today}T13:00:00.000Z`, tool: "desconocido", tokens: 50 }),
    ];

    fs.writeFileSync(tmpFile, lines.join("\n"), "utf8");

    try {
      const result = readUsage(tmpFile, today, {});
      expect(result).toEqual([
        { tool: "gemini", tasksToday: 2, tokensToday: 300, limitTasks: null },
        { tool: "codex", tasksToday: 1, tokensToday: 50, limitTasks: null },
      ]);
    } finally {
      if (fs.existsSync(tmpFile)) {
        fs.unlinkSync(tmpFile);
      }
    }
  });

  it("lee límites desde env GEMINI_DAILY_TASKS_LIMIT y CODEX_DAILY_TASKS_LIMIT si son enteros positivos", () => {
    const nonExistent = path.join(os.tmpdir(), `non-existent-${Math.random()}.jsonl`);
    const today = "2026-06-06";
    const env = {
      GEMINI_DAILY_TASKS_LIMIT: "50",
      CODEX_DAILY_TASKS_LIMIT: "invalid",
    };
    const result = readUsage(nonExistent, today, env);
    expect(result).toEqual([
      { tool: "gemini", tasksToday: 0, tokensToday: 0, limitTasks: 50 },
      { tool: "codex", tasksToday: 0, tokensToday: 0, limitTasks: null },
    ]);
  });
});
