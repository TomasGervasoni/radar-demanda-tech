// Registra una llamada a una IA de programación en data/logs/ia-usage.jsonl (no se versiona).
// El panel de estado lo lee para mostrar tareas y tokens de hoy. Uso: node scripts/log-ia.mjs gemini 1234 tarea.txt
import fs from "node:fs";

const [tool, tokens, task] = process.argv.slice(2);
fs.mkdirSync("data/logs", { recursive: true });
const line = { ts: new Date().toISOString(), tool, tokens: Number(tokens) || 0, task: task ?? "" };
fs.appendFileSync("data/logs/ia-usage.jsonl", JSON.stringify(line) + "\n");
