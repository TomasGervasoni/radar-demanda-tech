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
| Deploy | AWS (el mercado pide ~2x más AWS que Google Cloud; ver `docs/despliegue-aws.md`) |
| Reportes | Power BI |

**Proveedores de IA:** Ollama y Gemini se usan detrás de una **interfaz común de
proveedor** (por ejemplo `LlmProvider`). El resto del código depende de la
interfaz, nunca de un proveedor concreto; cambiar de uno a otro es configuración.

## Requerimientos (resumen)

Documento completo y aprobado:
<https://claude.ai/artifact/TSLMzUvnQg3R8daEiK9mg2>. Arquitectura y plan en
`docs/`.

**Centro del producto: el Perfil comodín.** Es lo mínimo que piden más de la
mitad de las ofertas de los últimos 90 días (general, y por perfil y país),
medido en **cuatro tipos de competencia**: tecnología, habilidad blanda,
certificación y evidencia (portfolio, proyectos, años de experiencia). El
usuario ve su % de avance y un plan de qué aprender primero.

**Actores:** visitante (Perfil comodín y panel público), usuario registrado
(carga sus competencias, avance, plan, feed de ofertas), admin (fuentes,
importaciones, corrección de clasificaciones) y el planificador (sistema).

**Carga 100% automática**, igual para todos: un importador diario consulta
**Get on Board** (principal, LATAM), **Himalayas**, **Remotive** (máx. 4
consultas por día) y **HN "Who is hiring"**. No hay carga manual de archivos ni
reenvío de avisos. Toda oferta guarda su fuente y su enlace original, y se
muestra con atribución (RN-18). LinkedIn, Workana, Freelancer.com y
Computrabajo **no se usan** (sus términos lo prohíben).

**Reglas de negocio clave**
- Cada requisito de una oferta es **indispensable** o **deseable** (sin
  aclarar = indispensable). "React o Vue" es **un** requisito con alternativas.
- Todo nombre se normaliza contra el catálogo de competencias y sus alias; lo
  desconocido queda "sin aprobar" hasta que el admin lo revise.
- Núcleo mínimo de un perfil: indispensable en ≥ 50% de sus ofertas.
  Especialización: ≥ 5%. Con menos de 30 ofertas se muestra "datos
  insuficientes". Los tres umbrales son configurables.
- Cobertura de una oferta = indispensables que el usuario cumple /
  indispensables de la oferta. **100%** = compatible (arriba, dispara push);
  **60–99%** = casi compatible, con "te falta: X, Y"; **< 60%** no aparece.
- Sueldos en moneda original y en USD mensual. Duplicados por (fuente,
  id externo): se actualiza, no se duplica.
- Certificaciones con costo (gratis, pago, desconocido): el plan recomienda
  primero las gratuitas y marca las otras con "Esta especialización puede tener
  costo".

**No funcionales:** bcrypt + JWT (cookie httpOnly en web, SecureStore en
móvil), roles verificados en el servidor, toda entrada (usuarios, APIs
externas, IA) validada con un esquema compartido, módulos separados que no leen
tablas ajenas, costo cero, panel público < 1 s con vistas materializadas, tests
y CI con GitHub Actions, SEO con renderizado en servidor.

**Orden de construcción:** ingesta e IA → API → web → móvil. Power BI y el
resto de lo "posterior" van después del MVP.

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

## Estándares de calidad

Detalle en `docs/estandares-de-calidad.md`. Resumen obligatorio:

- Una etapa se cierra solo con typecheck, tests y CI en verde **y la
  aprobación de Tomás**. Plan de etapas en `docs/plan-por-etapas.md`.
- Toda interfaz (web y móvil) respeta las **10 heurísticas de Nielsen**, con
  prioridad en la **visibilidad del estado del sistema**: nunca una espera sin
  feedback. Skeletons al cargar, indicador o barra de progreso en todo proceso
  de más de ~1 s, botones con estado ("Guardando…"), confirmación al terminar,
  estado de conexión y sincronización en el móvil, y fuente y fecha de
  actualización en cada dato del panel.
- Cada paso se explica en `docs/bitacora.md` (qué se tocó, dónde y el
  concepto), porque Tomás está aprendiendo TypeScript, React y Power BI.

## Ahorro de tokens

- **Antes de abrir archivos, leer `docs/INDEX.md`** (mapa de cada archivo con su propósito y exports). Regenerarlo con `node scripts/index-codigo.mjs` al agregar archivos.

- **Gemini CLI y Codex CLI programan, Claude revisa.** Las tareas de código se escriben chicas y
  precisas (un archivo o una función, con rutas y firmas) en un archivo de texto y se ejecutan
  con `bash scripts/gemini-task.sh tarea.txt` o `bash scripts/codex-task.sh tarea.txt` (siguen
  `GEMINI.md` y `AGENTS.md`). Repartir según límites: si uno agota su cupo o falla, usar el otro.
  Codex usa el plan ChatGPT Go de la mamá de Tomás (con su permiso): sin abusar. Claude revisa con
  `git diff`, typecheck y tests, y corrige solo lo necesario.
- **Ollama** (`qwen2.5-coder:7b`) queda para clasificar ofertas; programando resultó flojo.
- **Modelos:** Sonnet para el trabajo mecánico; Opus solo para revisar o decidir.
- Una sesión nueva (o `/compact`) por etapa, para no arrastrar todo el historial.
- Validar los cambios con `npm run typecheck` y los tests en vez de releer
  archivos enteros para comprobarlos.

## Comandos

Desde la raíz (corren en todos los workspaces):

```bash
npm run typecheck   # tsc --noEmit en cada workspace
npm test            # tests de cada workspace
npm run build       # compila lo que tenga build
```

Un workspace puntual: `npm run dev -w @radar/api`.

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
- Imports relativos con la extensión real `.ts`: Node 24 ejecuta TypeScript
  directo (type stripping) y `tsc` los reescribe a `.js` al compilar
  (`rewriteRelativeImportExtensions`). Por `erasableSyntaxOnly` no se usan `enum`
  ni `namespace`: en su lugar, uniones de strings o `z.enum`.
- Los tipos de datos que cruzan límites (API, web, móvil, IA) se definen como
  esquemas Zod en `packages/shared` y el tipo se deriva con `z.infer`.
- Mensajes de commit y comentarios en español; identificadores en inglés.

## Estructura

Monorepo con npm workspaces (detalle en `docs/arquitectura.md`):

```
apps/api/            # Node.js + TS: ingesta, API REST, lógica de negocio
apps/web/            # Next.js (etapa 5)
apps/mobile/         # Expo (etapa 8)
packages/shared/     # esquemas Zod y tipos compartidos (@radar/shared)
services/classifier/ # Python + FastAPI (etapa 3)
db/migrations/       # SQL numerado
docs/                # arquitectura, plan, estándares, bitácora
tsconfig.base.json   # configuración estricta que extiende cada workspace
```

## Entorno local

- **Windows 11**, PowerShell como shell principal.
- **Docker Desktop** está instalado pero el daemon suele estar apagado: hay que
  abrir Docker Desktop antes de levantar PostgreSQL.
- PostgreSQL corre siempre en contenedor, nunca nativo.

## Cosas que NO hay que hacer

- No commitear `.env` ni datos crudos de scraping.
- No instalar PostgreSQL nativo en Windows: el proyecto asume el contenedor.
- No bajar la estrictez de `tsconfig.base.json` para que compile algo. Si un chequeo
  molesta, el problema está en el código.
