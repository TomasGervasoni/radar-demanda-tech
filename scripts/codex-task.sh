#!/usr/bin/env bash
# Le pasa a Codex CLI una tarea chica escrita en un archivo. Corre en un sandbox que solo
# puede escribir dentro del repo; Claude revisa después con `git diff`, typecheck y tests.
# Uso: bash scripts/codex-task.sh ruta/a/tarea.txt
set -euo pipefail
cd "$(dirname "$0")/.."
codex exec -s workspace-write "$(cat "$1")" < /dev/null 2>&1 | grep -v "codex_mcp::connection_manager"
