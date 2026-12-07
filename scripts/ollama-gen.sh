#!/usr/bin/env bash
# Genera un borrador con el modelo local (Ollama) para ahorrar tokens de Claude.
# Uso: scripts/ollama-gen.sh archivo-prompt.txt > borrador.txt
# El borrador SIEMPRE se revisa y corrige antes de usarlo.
set -euo pipefail
MODEL="${OLLAMA_MODEL:-qwen2.5-coder:7b}"
# El spinner de ollama va a stderr: se descarta para dejar solo la respuesta.
ollama run --nowordwrap "$MODEL" < "$1" 2>/dev/null
