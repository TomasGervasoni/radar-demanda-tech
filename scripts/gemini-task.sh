#!/usr/bin/env bash
# Le pasa a Gemini CLI una tarea chica escrita en un archivo. Gemini edita los archivos del
# repo directamente (aprueba solo ediciones, no comandos); después Claude revisa con
# `git diff`, `npm run typecheck` y `npm test`. Registra tokens y modelo en data/logs/ia-usage.jsonl.
# Prueba los modelos de mayor a menor capacidad con cuota gratis; si uno da 503/429, pasa al siguiente.
# Si todos fallan, la tarea va a Codex (scripts/codex-task.sh).
# Uso: bash scripts/gemini-task.sh ruta/a/tarea.txt
set -uo pipefail
cd "$(dirname "$0")/.."
export GEMINI_CLI_TRUST_WORKSPACE=true # es nuestro propio repo
set -a; [ -f .env ] && . ./.env; set +a # toma GEMINI_API_KEY
MODELS="${GEMINI_MODELS:-gemini-3.6-flash gemini-3.5-flash gemini-3.5-flash-lite}"
for model in $MODELS; do
  out=$(timeout 600 gemini -m "$model" --approval-mode auto_edit -o json -p "$(cat "$1")" < /dev/null 2>&1) || true
  if printf '%s' "$out" | node -e '
const s = require("fs").readFileSync(0, "utf8");
const i = s.indexOf("{\n");
try {
  const j = JSON.parse(s.slice(i));
  if (j.error || typeof j.response !== "string") process.exit(1);
  const tokens = Object.values(j.stats?.models ?? {}).reduce((a, m) => a + (m.tokens?.total ?? 0), 0);
  console.log("[modelo: " + process.argv[2] + "]\n" + j.response);
  require("child_process").execFileSync("node", ["scripts/log-ia.mjs", "gemini", String(tokens), process.argv[2] + " · " + process.argv[1]]);
} catch { process.exit(1); }
' "$1" "$model"; then exit 0; fi
  echo "⚠ $model falló (503/límite); probando el siguiente…" >&2
done
echo "⚠ Gemini no respondió con ningún modelo; pasando a Codex" >&2
exec bash scripts/codex-task.sh "$1"
