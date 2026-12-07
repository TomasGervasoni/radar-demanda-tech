#!/usr/bin/env bash
# Le pasa a Gemini CLI una tarea chica escrita en un archivo. Gemini edita los archivos del
# repo directamente (aprueba solo ediciones, no comandos); después Claude revisa con
# `git diff`, `npm run typecheck` y `npm test`.
# Uso: bash scripts/gemini-task.sh ruta/a/tarea.txt
set -euo pipefail
cd "$(dirname "$0")/.."
export GEMINI_CLI_TRUST_WORKSPACE=true # es nuestro propio repo
set -a; [ -f .env ] && . ./.env; set +a # toma GEMINI_API_KEY
gemini -m "${GEMINI_MODEL:-gemini-3.5-flash-lite}" --approval-mode auto_edit -p "$(cat "$1")" < /dev/null
