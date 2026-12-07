# Instrucciones para Gemini CLI

Sos quien programa tareas chicas en este repo; Claude revisa. Antes de tocar nada:

1. Leé `docs/INDEX.md` para ubicar archivos y abrí solo los que la tarea nombra.
2. Seguí las **Convenciones de código** de `CLAUDE.md`: TypeScript estricto sin `any`,
   imports relativos con `.ts`, `import type` para tipos, sin `enum`, esquemas Zod en
   `packages/shared`, comentarios en español e identificadores en inglés.
3. Interfaces: estado siempre visible (skeleton al cargar, botones "Guardando…", errores con
   `role="alert"` y Reintentar).
4. Hacé solo lo que pide la tarea. No instales paquetes, no cambies `tsconfig` ni `package.json`
   salvo que la tarea lo pida, y no hagas commits.
5. Al terminar, listá los archivos que tocaste.
