# Radar de demanda tech

## Qué es este proyecto

Plataforma **web + app móvil** que analiza con IA ofertas de trabajo en relación
de dependencia y proyectos freelance para medir **qué lenguajes y tecnologías
pide el mercado** y cómo evoluciona esa demanda en el tiempo.

El pipeline ingiere ofertas de varias fuentes, extrae y normaliza las
tecnologías mencionadas con un LLM y expone series temporales por tecnología,
seniority, modalidad (empleo / freelance) y ubicación.

**Objetivo:** proyecto de portfolio para conseguir el primer empleo y clientes
freelance. La prioridad es que el código sea legible, testeado y reproducible,
por encima de la escala.

## Stack

TypeScript de punta a punta, salvo la clasificación en Python.

| Capa | Tecnología |
| --- | --- |
| Web | Next.js + React (TypeScript) |
| Móvil | React Native + Expo (TypeScript) |
| Backend / API | Node.js 24 + TypeScript 7 (ESM nativo, `"type": "module"`) |
| Clasificación | Python (extracción y normalización de tecnologías) |
| Base de datos | PostgreSQL en Docker (nunca nativo) |
| IA | Ollama local por defecto (`qwen2.5-coder:7b` sobre Vulkan, AMD RX 5700 XT) + Gemini como alternativa |
| Deploy | Google Cloud Run |
| Reportes | Power BI |

**Proveedores de IA:** Ollama y Gemini se usan detrás de una **interfaz común de
proveedor** (por ejemplo `LlmProvider`). El resto del código depende de la
interfaz, nunca de un proveedor concreto; cambiar de uno a otro es configuración.

## Funcionalidades

**Web (Next.js)**
- Dashboard de demanda: ranking de tecnologías y su evolución en el tiempo.
- Filtros por seniority, modalidad (empleo / freelance), ubicación y período.
- Detalle por tecnología: tendencia, tecnologías que suelen pedirse juntas y
  ofertas de ejemplo.
- Comparador entre tecnologías.

**Móvil (React Native + Expo)**
- Consulta rápida del ranking y las tendencias desde la misma API.
- Seguimiento de tecnologías favoritas.

**Backend**
- API que sirve los datos a la web y a la app.
- Ingesta de ofertas y clasificación con IA (Python + proveedor de LLM).
- Exportación de datos para los reportes de Power BI.

## Reglas del proyecto

- **Idioma:** todo en español (docs, commits, comentarios). El `README` va
  también en inglés. Identificadores de código en inglés.
- **Todo gratis:** solo herramientas, servicios y capas gratuitas. Nada que
  requiera pagar.
- **Orden de construcción:** primero el MVP de web + API; la app móvil viene
  después.
- **Explicar los conceptos:** al introducir una herramienta, patrón o decisión
  nueva, explicar brevemente qué es y por qué se usa (es un proyecto para
  aprender).
- **Calidad:** tests, validación de datos de entrada y CI desde el principio.
- **Scraping responsable:** antes de scrapear una fuente, revisar sus Términos
  de Servicio y su `robots.txt`. Si no lo permiten, no se scrapea; se busca una
  API oficial u otra fuente.

## Ahorro de tokens

- El código repetitivo (boilerplate, tipos, tests sencillos, CRUD) se genera
  con **Continue + Ollama** en local, no con Claude.
- Validar los cambios con `npm run typecheck` y los tests en vez de releer
  archivos enteros para comprobarlos.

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
