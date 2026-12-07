#!/usr/bin/env bash
# Le pasa a Gemini CLI una tarea chica escrita en un archivo. Gemini edita los archivos del
# repo directamente (aprueba solo ediciones, no comandos); después Claude revisa con
# `git diff`, `npm run typecheck` y `npm test`. Registra tokens en data/logs/ia-usage.jsonl.
# Uso: bash scripts/gemini-task.sh ruta/a/tarea.txt
set -euo pipefail
cd "$(dirname "$0")/.."
export GEMINI_CLI_TRUST_WORKSPACE=true # es nuestro propio repo
set -a; [ -f .env ] && . ./.env; set +a # toma GEMINI_API_KEY
out=$(gemini -m "${GEMINI_MODEL:-gemini-3.5-flash-lite}" --approval-mode auto_edit -o json -p "$(cat "$1")" < /dev/null 2>&1) || true
printf '%s' "$out" | node -e '
const s = require("fs").readFileSync(0, "utf8");
const i = s.indexOf("{\n");
try {
  const j = JSON.parse(s.slice(i));
  const tokens = Object.values(j.stats?.models ?? {}).reduce((a, m) => a + (m.tokens?.total ?? 0), 0);
  console.log(j.response);
  require("child_process").execFileSync("node", ["scripts/log-ia.mjs", "gemini", String(tokens), process.argv[1]]);
} catch { console.log(s.split("\n").filter((l) => !/True color|Ripgrep/.test(l)).slice(-12).join("\n")); }
' "$1"
