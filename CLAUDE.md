# Radar de demanda tech

## Qué es este proyecto

Herramienta que mide **qué tecnologías está pidiendo el mercado laboral** y cómo
evoluciona esa demanda en el tiempo. La idea es ingerir avisos de empleo de
varias fuentes, normalizar los stacks mencionados y exponer series temporales
por tecnología, seniority y ubicación.

Es un proyecto de portfolio: la prioridad es que el pipeline sea legible y
reproducible, por encima de la escala.

> ⚠️ **Supuestos a confirmar.** El alcance de arriba está inferido del nombre del
> proyecto, no fue especificado. Si el radar apunta a otra cosa (tendencias de
> repos de GitHub, encuestas tipo Stack Overflow, demanda interna de una
> empresa), corregí esta sección antes de construir sobre ella.

## Stack

- **Runtime:** Node.js 24 (ESM nativo, `"type": "module"`)
- **Lenguaje:** TypeScript 7 en modo estricto reforzado (ver `tsconfig.json`)
- **Base de datos:** PostgreSQL en Docker (no instalado de forma nativa)
- **LLM local:** Ollama con `qwen2.5-coder:7b` sobre Vulkan (AMD RX 5700 XT)

## Comandos

```bash
npm run typecheck   # tsc --noEmit, sin emitir
npm run build       # compila src/ -> dist/
npm run dev         # watch mode con strip-types nativo de Node
npm start           # corre dist/index.js
```

## Convenciones de código

- **Todo el código en TypeScript estricto.** `any` no se usa; si un tipo es
  genuinamente desconocido va `unknown` y se estrecha con un type guard.
- `noUncheckedIndexedAccess` está activo: **todo acceso por índice devuelve
  `T | undefined`**. Hay que chequearlo, no castear para silenciarlo.
- `verbatimModuleSyntax` está activo: usar `import type { X }` para imports que
  son solo de tipos.
- `exactOptionalPropertyTypes` está activo: `{ x?: string }` no acepta
  `{ x: undefined }`. Si un campo puede ser explícitamente nulo, tipalo como
  `x?: string | undefined`.
- Imports relativos con extensión `.js` (resolución NodeNext), incluso cuando el
  archivo fuente es `.ts`.
- Mensajes de commit y comentarios en español; identificadores en inglés.

## Estructura

```
src/
  index.ts        # punto de entrada
dist/             # build, ignorado por git
data/raw/         # datos crudos de scraping, ignorados por git
```

## Entorno local

- **Windows 11**, PowerShell como shell principal.
- **Docker Desktop** está instalado pero el daemon suele estar apagado: hay que
  abrir Docker Desktop antes de levantar PostgreSQL.
- PostgreSQL corre siempre en contenedor, nunca nativo.

## Cosas que NO hay que hacer

- No commitear `.env` ni datos crudos de scraping.
- No instalar PostgreSQL nativo en Windows: el proyecto asume el contenedor.
- No bajar la estrictez del `tsconfig.json` para que compile algo. Si un chequeo
  molesta, el problema está en el código.
