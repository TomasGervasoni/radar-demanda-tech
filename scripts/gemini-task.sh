#!/usr/bin/env bash
# Le pasa a Gemini CLI una tarea chica escrita en un archivo. Gemini edita los archivos del
# repo directamente (aprueba solo ediciones, no comandos); después Claude revisa con
# `git diff`, `npm run typecheck` y `npm test`.
# Uso: bash scripts/gemini-task.sh ruta/a/tarea.txt
set -euo pipefail
cd "$(dirname "$0")/.."
gemini --approval-mode auto_edit -p "$(cat "$1")" < /dev/null
