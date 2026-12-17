# Bitácora

Cada paso explica **qué se tocó, dónde y el concepto detrás**, para poder
contarlo en una entrevista. Va de lo más viejo a lo más nuevo.

---

## Etapa 1 · Paso 1: monorepo con npm workspaces

**Qué se hizo**

- `package.json` (raíz): ahora declara `"workspaces": ["packages/*", "apps/*"]`
  y sus scripts (`typecheck`, `test`, `build`) corren en todos los proyectos.
- `tsconfig.base.json`: es el viejo `tsconfig.json`, renombrado. Tiene toda la
  configuración estricta y cada proyecto la *hereda* con `"extends"`.
- `packages/shared/`: paquete `@radar/shared` con los esquemas de una oferta
  (`src/job.ts`).
- `apps/api/`: paquete `@radar/api`; el viejo `src/index.ts` se movió acá.
- `.gitattributes`: fuerza fin de línea LF para que Windows no ensucie los
  diffs.

**Conceptos**

- **Monorepo y workspaces.** Un solo repositorio con varios proyectos. npm crea
  un acceso directo en `node_modules/@radar/shared` que apunta a
  `packages/shared`, así la API importa `from "@radar/shared"` como si fuera
  una biblioteca publicada, pero usa el código local. Si cambia un tipo
  compartido, el error aparece en todos los proyectos a la vez.
- **Zod: un esquema, dos usos.** `JobInputSchema` describe cómo es una oferta
  válida. Sirve para *validar* datos reales cuando el programa corre
  (`JobInputSchema.parse(dato)` falla si algo no cumple) y para *generar el
  tipo* de TypeScript (`type JobInput = z.infer<typeof JobInputSchema>`), sin
  escribir la misma forma dos veces. TypeScript solo controla mientras
  programás; Zod controla lo que llega de afuera.
- **`z.enum` en vez de `enum`.** Los valores fijos (seniority, modalidad) son
  listas de strings. No se usa el `enum` de TypeScript porque Node no lo puede
  ejecutar sin compilar (ver abajo).
- **`.refine`.** Agrega una regla que mira varios campos juntos: el sueldo
  mínimo no puede ser mayor que el máximo.
- **TypeScript sin compilar en desarrollo.** Node 24 ejecuta `.ts` borrando las
  anotaciones de tipo (*type stripping*). Por eso:
  - los imports relativos llevan `.ts` (`from "./job.ts"`), y al compilar `tsc`
    los cambia a `.js` (`rewriteRelativeImportExtensions`);
  - `erasableSyntaxOnly` prohíbe la sintaxis que no se puede simplemente
    borrar, como `enum`.

**Cómo se verifica**

```powershell
npm run typecheck
node apps/api/src/index.ts
```

El segundo comando imprime las fuentes habilitadas leídas desde
`@radar/shared`: prueba que la API ya usa el paquete compartido.

**Pregunta de entrevista:** *¿Por qué un monorepo?* Porque la web, la app y la
API comparten tipos y validaciones; en repos separados habría que publicar ese
paquete o copiarlo, y se desincronizan.

---

## Etapa 1 · Paso 2: tests y CI

- `packages/shared/src/job.test.ts`: tests del esquema de oferta con
  **Vitest**. El borrador lo generó Ollama en local y se corrigió a mano (usaba
  funciones de Vitest que no existen): así se ahorra uso de Claude.
- `.github/workflows/ci.yml`: **CI** (integración continua). En cada push,
  GitHub levanta una máquina, instala todo con `npm ci` y corre typecheck y
  tests. Si algo falla, el commit queda en rojo.
- `scripts/ollama-gen.sh`: genera borradores con el modelo local.

**Concepto: test automático.** Un test es código que ejecuta tu código con un
dato conocido y verifica el resultado (`expect(...).toBe(true)`). Los criterios
de aceptación de las historias de usuario se escriben así, y el CI los corre
siempre.

---

## Etapa 1 · Paso 3: PostgreSQL en Docker y migraciones

- `docker-compose.yml`: describe el contenedor de PostgreSQL 17. Con
  `docker compose up -d` se levanta igual en cualquier PC. Los datos viven en
  un **volumen** con nombre, así no se pierden si se borra el contenedor.
- `.env.example`: variables de entorno de ejemplo. Se copia a `.env` (que nunca
  se commitea) con la contraseña real.
- `db/migrations/0001_ingesta.sql`: crea `source`, `import_run` y `job` del
  modelo de datos. Las reglas de negocio quedan en la base: `UNIQUE (source_id,
  external_id)` impide duplicados (RN-15) y los `CHECK` rechazan valores
  inválidos aunque falle el código.
- `apps/api/src/db/migrate.ts`: aplica en orden las migraciones pendientes,
  cada una en una **transacción** (o se aplica entera o nada), y las anota en
  `schema_migration` para no repetirlas.

**Cómo se verifica**

```powershell
docker compose up -d
npm run db:migrate
```

**Pregunta de entrevista:** *¿Por qué migraciones y no crear las tablas a
mano?* Porque el esquema queda versionado en Git junto al código; cualquiera
reproduce la misma base y cada cambio queda registrado.

---

## Etapa 1 · Paso 4: importador de Get on Board

Todo vive en `apps/api/src/modules/ingestion/` (el **módulo de Ingesta**):

- `sources/getonboard.ts`: describe con Zod la respuesta de la API y la
  convierte a nuestra oferta (`toJobInput`): HTML a texto, ids de seniority y
  modalidad a nuestros valores, fecha Unix a `Date`, sueldo en USD por mes.
- `repository.ts`: las consultas SQL del módulo. `upsertJob` usa
  `INSERT ... ON CONFLICT DO UPDATE` (**upsert**): si la oferta ya existe la
  actualiza en vez de duplicarla (RN-15). `closeUnseenJobs` cierra las que ya no
  aparecen (RN-16).
- `import-getonboard.ts`: recorre las 5 categorías tech página por página,
  valida cada oferta y registra la ejecución en `import_run` (RF-02). Muestra
  el progreso en consola (visibilidad del estado). Una oferta inválida se
  cuenta como error y no frena la corrida.
- `run-import.ts`: el comando `npm run import`.

**Conceptos**

- **Validar en el borde.** Lo que llega de una API externa es `unknown`: puede
  cambiar sin aviso. Se valida con Zod antes de usarlo, así un cambio de la API
  da un error claro en vez de datos corruptos en la base.
- **Consultas parametrizadas.** Los valores viajan aparte (`$1`, `$2`), nunca
  pegados al texto SQL: eso evita la *inyección SQL*.
- **Funciones puras y testeables.** `toJobInput` no toca la red ni la base:
  recibe un dato y devuelve otro. Por eso se testea con una oferta inventada,
  sin internet.

**Resultado real (7/12/2026):** 551 ofertas importadas. Al correrlo de nuevo:
0 nuevas, 551 actualizadas, 0 duplicadas.

```powershell
npm run import
```

---

## Etapa 1 · Paso 5: API mínima con Fastify

- `apps/api/src/app.ts`: arma el servidor con dos rutas. `GET /health` dice si
  la API está viva; `GET /jobs?limit=20&offset=0` lista las ofertas vigentes,
  cada una con su fuente y enlace original (RN-18). Los parámetros se validan
  con Zod y, si están mal, responde 400 con un mensaje claro.
- `apps/api/src/index.ts`: conecta la app con la base real y la pone a escuchar.
- `listJobs` en `modules/ingestion/repository.ts`: la consulta SQL, paginada.
- `apps/api/src/app.test.ts`: tests de las rutas sin base de datos.

**Conceptos**

- **Inyección de dependencias.** `buildApp` no crea la conexión a la base:
  recibe una función `listJobs`. En producción se le pasa la real; en los tests,
  una falsa que devuelve datos fijos. Así los tests son rápidos y no necesitan
  Docker.
- **Paginación** (`limit` y `offset`): nunca se devuelven miles de filas de
  una; se piden de a páginas.

```powershell
npm run dev -w @radar/api
```

y abrir <http://localhost:3000/jobs?limit=5>.

---

## Etapa 2: Himalayas, Remotive y HN "Who is hiring"

Todo vive en `apps/api/src/modules/ingestion/` (el **módulo de Ingesta**):

- `source-adapter.ts`: define la interfaz `SourceAdapter` (slug, fetchPages, toJobInput); concepto: una interfaz es un contrato y el importador genérico `import-source.ts` trabaja con cualquier fuente sin conocerla (patrón adaptador).
- `sources/himalayas.ts`: pagina con cursor, máximo 30 páginas, pausa de 1,1 s por el límite de 60 pedidos por minuto, filtra solo categorías tech.
- `sources/remotive.ts`: un solo pedido por corrida; `run-import.ts` lo salta si ya hubo 4 corridas en 24 h, tal como piden sus términos; el sueldo es texto libre y no se usa.
- `sources/hn.ts`: busca el último hilo mensual de "Who is hiring" y cada comentario de primer nivel es una oferta.
- `run-import.ts`: corre todas las fuentes y si una falla las otras siguen.
- Concepto `async generator` (async function* con yield): entrega las páginas de a una sin cargar todo en memoria.
- El código de las fuentes y sus tests los escribió Ollama en la GPU local y Claude los corrigió: errores típicos encontrados: filtro tech invertido, Remotive hacía varios pedidos (violaba el límite), tipos inexistentes, tests que esperaban valores que no existen. Resultado real: Himalayas 222, Remotive 4, HN 161, más 551 de Get on Board = 938 ofertas.

**Pregunta de entrevista:** *¿Por qué un adaptador por fuente?*

Para sumar una fuente nueva alcanza con escribir su adaptador: el importador, el registro de ejecuciones y la base no cambian (principio abierto/cerrado). Además cada adaptador se testea solo, sin red.

```powershell
npm run import
npm run import -- hn
```


**Pendiente para decidir:** la API de cotizaciones a USD (Himalayas trae sueldos anuales y en otras monedas) y la programación diaria automática (Programador de tareas de Windows).

---

## Etapa 2 (cierre): sueldos en USD e importación diaria

- `db/migrations/0002_cotizaciones.sql`: tabla `exchange_rate` y columna
  `job.salary_usd_monthly` (RN-14).
- `modules/ingestion/exchange-rates.ts` (borrador de Ollama): baja las
  cotizaciones del día de open.er-api.com (gratis, con atribución, sin
  redistribuir) y `toMonthlyUsd` pasa cualquier sueldo a USD por mes: anual /12,
  por hora ×160, promedio entre mínimo y máximo.
- `scripts/import-diario.ps1` + tarea "Radar de demanda tech - importacion
  diaria" en el Programador de tareas de Windows (6:00). Si la PC estaba
  apagada, corre al encenderla. Deja un log en `data/logs/`.

## Etapa 3: clasificación con IA

- `packages/shared/src/classification.ts`: el **contrato** entre Python y Node
  (perfil, seniority, modalidad, países y requisitos con alternativas).
- `services/classifier/` (Python + FastAPI, borrador de Ollama muy corregido):
  - `providers.py`: interfaz común `ClassifierProvider` con `OllamaProvider`
    (por defecto, en tu GPU) y `GeminiProvider` (respaldo, solo si hay
    `GEMINI_API_KEY`). `FallbackClassifier` reintenta una vez y pasa al
    siguiente (RF-04, RF-05).
  - Ollama usa **salida estructurada**: se le pasa el esquema JSON y el modelo
    está obligado a respetarlo; igual se valida con Pydantic.
  - `tests/`: 7 tests con proveedores falsos (sin IA real).
- `db/migrations/0003_clasificacion.sql`: `profile`, `competency`,
  `competency_alias`, `requirement`, `requirement_option`.
- `db/migrations/0004_catalogo_inicial.sql`: 118 competencias aprobadas con sus
  alias (Ollama generó el borrador; se cortó en un bucle y se limpió con un
  script).
- `apps/api/src/modules/catalog/`: `resolveCompetency` lleva "ReactJS" a React;
  lo desconocido entra **sin aprobar** (RN-03).
- `apps/api/src/modules/classification/`: `npm run classify` manda cada oferta
  pendiente al clasificador, vuelve a validar con Zod y guarda todo en **una
  transacción**. Lo que falla queda "para revisión" (HU-02). Los datos de la
  fuente ganan: la IA solo completa lo que falta.

**Ajuste de calidad:** la primera prueba tardaba 57 s por oferta y anotaba
tareas del puesto como "tecnologías". Recortando el texto y precisando el
prompt bajó a ~23 s y los requisitos salen limpios (Go, gRPC, Docker, Inglés,
"3+ años de experiencia"; los deseables como `nice_to_have`).

```powershell
npm run classifier:dev   # en una terminal
npm run classify         # en otra
```

**Pregunta de entrevista:** *¿Por qué validar la respuesta de la IA dos
veces?* Porque un LLM puede devolver cualquier cosa. Python la valida al
recibirla y Node la vuelve a validar con el esquema compartido antes de tocar
la base: si alguien cambia un lado, el otro igual protege los datos.

---

## Etapa 4: analítica y API pública

- `db/migrations/0005_analitica.sql`: dos **vistas materializadas**.
  `mv_job_competency` tiene una fila por (oferta, competencia aprobada) y
  `mv_classified_job` una por oferta clasificada. Son tablas de resultados que
  PostgreSQL recalcula (`REFRESH ... CONCURRENTLY`, sin bloquear lecturas)
  después de importar y cada 25 ofertas clasificadas. Power BI se conecta a
  estas mismas vistas.
- `packages/shared/src/analytics.ts`: umbrales (`THRESHOLDS`: 50%, 5%, 30
  ofertas, 90 días) y esquemas de las respuestas.
- `apps/api/src/modules/analytics/`: `buildFilters` arma el `WHERE`
  parametrizado (tests de Ollama, corregidos); `repository.ts` calcula el
  Perfil comodín, el ranking con sueldo promedio en USD y la tendencia mensual.
- Rutas nuevas: `GET /stats/wildcard-profile`, `/stats/ranking`,
  `/stats/trend/:competencyId` y `/stats/status` (fuentes y fecha de la última
  importación, para mostrar siempre de dónde salen los datos).

**Simplificación a defender:** si una oferta pide "React o Vue", cuenta para
las dos en el Perfil comodín. Es una aproximación consciente; el cálculo exacto
por grupos de alternativas queda para la etapa de recomendación.

---

## Etapa 5: web pública con Next.js

- `apps/web/` (Next.js 16 + React 19 + Tailwind). Dos páginas: `/` con el
  **Perfil comodín** y `/ranking` con las competencias más pedidas y su sueldo
  promedio en USD. Ambas se generan en el servidor (SEO, RNF-10).
- `src/lib/api.ts`: pide los datos a la API, los valida con los esquemas
  compartidos y los guarda en caché unos minutos (`"use cache"`).
- `src/components/` (borradores de Ollama, corregidos): `ShareBar`,
  `CompetencyGroups`, `SkeletonList`, `DataStatusBanner`, `FilterForm`,
  `ErrorMessage`.

**Heurísticas de Nielsen aplicadas**

1. *Visibilidad:* cada sección carga detrás de un `<Suspense>` con un
   **skeleton** y un texto ("Calculando el Perfil comodín…"); el botón de
   filtros pasa a "Actualizando…" con spinner; una franja dice cuántas ofertas
   hay, de qué fuentes, cuándo se importaron y si la IA está clasificando.
2. *Lenguaje del usuario:* todo en español, perfiles con nombres legibles.
9. *Errores:* si la API no responde: "No pudimos conectarnos con la API…
   Recargá la página en unos segundos". Con menos de 30 ofertas: "Datos
   insuficientes", nunca un porcentaje engañoso.
10. *Ayuda:* "¿Cómo se calcula?" desplegable en la portada.

**Concepto: Server Components y Suspense.** Las páginas son componentes que
corren en el servidor y pueden hacer `await` de datos. `<Suspense>` muestra el
skeleton mientras ese `await` termina y después "transmite" (streaming) el
contenido real, sin bloquear el resto de la página.

```powershell
npm run dev -w @radar/api   # API en :3000
npm run dev -w @radar/web   # web en http://localhost:3001
```

## Etapa 6: cuenta y recomendación

**Qué se hizo.** Registro e inicio de sesión, la carga de competencias del usuario, el feed de
ofertas ordenado por cobertura, el avance hacia el Perfil comodín con un plan de estudio y el
seguimiento de ofertas (favorita, postulé, descartada).

**Dónde.**
- `db/migrations/0006_identidad.sql`: usuarios, sesiones, intentos de login, competencias del usuario y seguimiento.
- `apps/api/src/modules/identity/`: contraseñas, tokens y rutas `/auth/*` y `/me`.
- `apps/api/src/modules/recommendation/`: cobertura en SQL (`repository.ts`), avance y plan (`progress.ts`, con tests) y rutas.
- `apps/web/src/lib/client.ts` y las páginas `/cuenta`, `/perfil` y `/ofertas`.

**Conceptos.**
- **bcrypt:** guarda un *hash* lento de la contraseña, nunca la contraseña. Si alguien roba la base, no puede leerlas.
- **JWT de acceso + refresh token:** el JWT es un pase firmado que dura 15 minutos y la API lo verifica sin ir a la base. El refresh token dura 30 días, se guarda solo como hash y se *rota*: cada uso lo invalida y entrega uno nuevo, así un token robado sirve una sola vez.
- **Cookies httpOnly:** el navegador las manda solo, pero el JavaScript de la página no puede leerlas, lo que frena el robo de sesión por XSS. El móvil usará el header `Authorization: Bearer`.
- **Rewrites de Next:** el navegador llama a `/api/...` en la misma web y Next lo reenvía a la API. Al ser el mismo origen, las cookies viajan sin configurar CORS.
- **Cobertura en SQL:** por cada oferta se agrupan sus requisitos; un grupo "React o Vue" se cumple con cualquiera de las dos (`bool_or`). Cobertura = indispensables cumplidos / indispensables. Las funciones de ventana (`count(*) OVER ()`) cuentan el total sin otra consulta.
- **Plan de estudio:** para cada competencia que falta se cuentan las ofertas que pasarían al 100% si la aprendés. Ante empate van primero las gratuitas.
- **Debounce:** el buscador espera 250 ms sin teclear antes de consultar, para no mandar una consulta por letra.

**Método.** Ollama escribió los borradores de los tests y de los tres componentes web. Los corregí:
el `try/catch` quedaba afuera de la transición (los errores no se veían), "Ver más" reemplazaba
la lista en vez de agregar, usaba `react-router-dom` y `alert()`, y los tests no completaban los tipos.

## Etapa 7: administración

**Qué se hizo.** Un panel `/admin` con cuatro pestañas: competencias pendientes (aprobar,
fusionar con una existente o descartar), corrección de clasificaciones (editar los requisitos de
una oferta), historial de importaciones y auditoría de lo que hizo cada admin.

**Dónde.**
- `db/migrations/0007_admin.sql`: quién corrigió cada oferta y la tabla `admin_audit`.
- `apps/api/src/modules/admin/`: consultas (`repository.ts`), rutas protegidas (`routes.ts`) y sus tests.
- `apps/api/src/modules/identity/make-admin.ts`: `npm run make-admin -- email` da el rol de admin.
- `packages/shared/src/admin.ts`: esquemas de todo lo que viaja entre la API y el panel.
- `apps/web/src/components/AdminPanel.tsx`, `PendingCompetencies.tsx`, `ReviewJobs.tsx`, `AdminTables.tsx`.

**Conceptos.**
- **Autorización en el servidor:** la web esconde el panel a quien no es admin, pero la protección real es `requireUser("admin")` en cada ruta de la API (401 sin sesión, 403 sin rol). Los tests lo comprueban.
- **Transacciones:** fusionar "Communication" en "Comunicación" toca cuatro tablas (opciones de requisitos, competencias de usuarios, alias y el catálogo). Va todo en un `BEGIN … COMMIT`: o se aplica entero o no se aplica nada.
- **Fusionar conserva el alias:** el nombre descartado queda como alias del correcto, así la próxima vez que la IA lo nombre se resuelve solo.
- **Auditoría:** cada acción del admin queda registrada con quién, qué, sobre qué y cuándo.
- **Refresco de vistas materializadas:** después de cada corrección se recalculan, por eso el cambio se ve enseguida en el panel público.

**Método.** Ollama escribió los esquemas compartidos (bien a la primera), dos paneles y los tests.
Corregí que redefinía esquemas en vez de importarlos, usaba `OkSchema` como función, el botón
"Fusionar con…" no abría ningún buscador y la lista decía "no hay pendientes" mientras cargaba.

## Etapa 8: app móvil (en curso)

**Qué se hizo.** App con Expo SDK 58 en `apps/mobile`: Perfil comodín, avance, feed de ofertas con
seguimiento, cuenta y avisos. Funciona sin conexión y siempre muestra el estado de la red.

**Dónde.** `apps/mobile/src/lib/` (`api.ts`, `session.tsx`, `offline.ts` con tests, `connection.tsx`,
`alerts.ts`, `useCachedFetch.ts`) y las pantallas en `apps/mobile/src/app/`.

**Conceptos.**
- **SecureStore:** los tokens se guardan cifrados por el sistema (Keystore en Android), no en texto plano. En el móvil no hay cookies: el token va en el header `Authorization: Bearer`.
- **Caché primero:** cada pantalla muestra al instante lo último guardado (con su fecha) y después lo actualiza. Sin red, sigue mostrando eso.
- **Cola sin conexión:** marcar una oferta sin red la guarda en una cola; al volver la conexión se envía sola. Por oferta queda solo el último cambio.
- **Context de React:** la sesión y la conexión se comparten entre pantallas sin pasar props de una en una.
- **Avisos sin servidor de push:** una tarea en segundo plano revisa el feed cada tanto y muestra una notificación local por cada oferta nueva al 100%. Evita depender de Firebase.
- **Una sola copia de React:** en un monorepo, la web y el móvil tienen que usar la misma versión; dos copias rompen la app. Se fija con `overrides` en el `package.json` raíz.
- **`docs/INDEX.md`:** mapa generado del código para encontrar archivos sin abrirlos.

**Método.** Ollama escribió los tests de la cola y la pantalla de cuenta; ambos se reescribieron
(estados inexistentes, errores tragados con `catch` vacío y `any`).

## Panel de estado, Perfil comodín siempre visible y errores claros

- **Qué se tocó:** `apps/api/src/modules/status/` (recolecta el estado de Docker/Postgres, API, web, clasificador, Ollama y Metro, y el consumo de Gemini/Codex desde `data/logs/ia-usage.jsonl`), ruta `GET /admin/status` (solo admin), comando `npm run estado`, página `/admin/estado` (se refresca sola, pensada para el celular), `topItems` en el Perfil comodín y `ErrorBox` en la app.
- **Concepto — el porcentaje:** el % de una competencia es *ofertas que la piden ÷ ofertas clasificadas*. No es un promedio. Ejemplo real: Inglés 71 de 268 = 26%.
- **Concepto — sesgo de la muestra:** la muestra venía mayormente de Himalayas (global, en inglés). La clasificación ahora intercala fuentes. Además, la mayoría de los nombres que extrae la IA quedan "sin aprobar" y no cuentan hasta que el admin los apruebe o fusione.
- **Concepto — errores:** la app muestra un mensaje claro en español y, en desarrollo (`__DEV__`), un "Ver detalle técnico" con el error crudo.

## Cobertura IT amplia y Perfil comodín por nivel

- **Qué se tocó:** Get on Board suma `cybersecurity` y `technical-support`; el filtro de Himalayas acepta ML/IA, bases de datos, cloud, seguridad, soporte e infraestructura. `StatsFilter` tiene `seniority` (junior / semi_senior / senior; senior incluye "expert"). El Perfil comodín devuelve `expectations` (promedio de requisitos indispensables y deseables por oferta + núcleo de 5 tecnologías) y la web muestra "Lo que realmente se espera".
- **Concepto — dato vs interpretación:** el bloque separa lo medido (promedios y núcleo, calculados de las ofertas) de la interpretación (texto fijo por nivel sobre qué suele evaluarse en una entrevista). La segunda parte no se presenta como dato.

## Crash del APK en el Redmi Note 8

- **Síntoma:** el APK se cerraba al abrir. Con `adb shell dumpsys dropbox --print data_app_crash` salió la causa: `NoSuchMethodException: androidx.work.impl.WorkDatabase_Impl.<init>`.
- **Concepto — R8/minificación:** en los builds de release Android "adelgaza" el código y borra lo que cree que nadie usa. WorkManager (que usa `expo-background-task`) crea su base de datos por reflexión, así que R8 le borró el constructor. Se arregla con reglas "keep" (`extraProguardRules` en `expo-build-properties`). En Expo Go no pasa porque no minifica.

## Certificaciones deducidas (etapa 11)

- **Problema:** las ofertas casi nunca piden certificaciones, así que contarlas por frecuencia da una lista vacía.
- **Solución:** `apps/api/src/modules/analytics/certifications.ts` tiene un catálogo de certificaciones reales y las tecnologías que cubre cada una. El puntaje es Σ (% de ofertas que piden la tecnología como indispensable + ½ · % como deseable). Se recomiendan las de mayor puntaje; a igualdad, la gratuita primero. Se muestra el cálculo y se marca como "deducida".
- **Concepto — dato vs deducción:** el catálogo y los costos los mantiene una persona (aproximados); lo único medido son los porcentajes de las ofertas.

## Solo ofertas de IT, formación y combinaciones ganadoras

- **Migración 0008 (`db/migrations/0008_solo_it.sql`):** las vistas `mv_classified_job` y `mv_job_competency` excluyen ofertas que no son de IT: título de rol de negocio sin nada técnico, o sin ninguna tecnología aprobada y con descripción de otra disciplina (contabilidad, derecho, enfermería, etc.). Salieron 23 de 498. Si una oferta parece IT pero no pide tecnologías aprobadas (ej. "SIEM Engineer") se conserva: ahí falta ampliar el catálogo desde el admin.
- **Formación (`analytics/education.ts`, `GET /stats/education`):** árbol de formación detectado con expresiones regulares sobre la descripción (grado, tecnicatura, máster/curso). **Concepto — regex:** un patrón de texto que busca palabras; es aproximado y por eso se avisa. Hoy el 65% de las ofertas no menciona ninguna formación.
- **Combinaciones ganadoras:** trayectos definidos a mano (formación + certificación). El dato es cuántas ofertas mencionan la formación, cuántas piden tecnologías que cubre la certificación y cuántas ambas; el "por qué funciona" es interpretación y se marca así.
- **Claves del éxito:** tecnologías indispensables que se repiten en ofertas junior y senior (dato) más consejos (interpretación).

## Etapa 10: cargar el perfil desde el CV (prompt + JSON)

- **Decisión de privacidad (cambió):** pedir una clave de Gemini generaba desconfianza, así que se quitó. Ahora la app da un **prompt con botón "Copiar"**; el usuario lo usa junto con su CV en la IA que prefiera (ChatGPT, Gemini, Claude…) y carga acá el **JSON** que le devuelve (pegado o como archivo .json). El CV nunca pasa por nuestro servidor.
- **Qué se tocó:** `packages/shared/src/cv.ts` (prompt con el catálogo, esquema Zod fijo del JSON, `parseCvJson` con mensajes claros en español, tests), `POST /me/competencies/from-cv` (con `preview: true` solo simula) y `GET /competencies/names`, y `CvImport` en la web y en Cuenta (app): copiar prompt, pegar/subir, **vista previa** y confirmar.
- **Concepto — validar la salida de una IA:** una IA puede devolver JSON roto o con otra forma; por eso se valida con un esquema y se explica el error en lenguaje simple antes de guardar nada. **Concepto — catálogo cerrado:** el prompt incluye los nombres válidos y el servidor descarta lo que no esté en el catálogo aprobado.
- **No se carga el nivel (seniority).** Formación y nivel de idioma se muestran en la vista previa pero hoy no se guardan.

## App: avisos claros en Expo Go y edición de competencias

- **Avisos:** Expo Go no soporta tareas en segundo plano. `useAlerts` detecta Expo Go (`Constants.executionEnvironment`), muestra un mensaje claro y deja el interruptor como estaba; ante cualquier otro error muestra mensaje claro + "Ver detalle técnico" (solo en desarrollo) y relee el estado real de la tarea.
- **Competencias en la app:** `CompetencyEditor` (pantalla Cuenta) busca en el catálogo, agrega y quita competencias y guarda cada cambio al instante con "Guardando…" / "Guardado ✓".

## Auditoría de datos (`/admin/datos`) y porcentaje por "cualquier mención"

- **Fórmula (aclarada):** % de una competencia = ofertas de IT clasificadas que la **incluyen en cualquier parte** (indispensable o deseable) ÷ ofertas de IT clasificadas de los últimos 90 días. Cada competencia es independiente: no suman 100%. Antes el Perfil comodín contaba solo "indispensable"; ahora cuenta cualquier mención y muestra aparte cuántas la piden como indispensable (`requiredJobs`).
- **Página `/admin/datos` (solo admin):** barras con cantidades absolutas por fuente, embudo (guardadas → clasificadas → descartadas por no ser IT → entran al cálculo), controles de calidad (vacías, mal escritas, duplicadas), top de competencias con una **búsqueda de texto independiente** para validar a la IA, y una oferta real cruda y clasificada. API: `GET /admin/data-audit`.
- **Concepto — validar contra una medición independiente:** para no confiar a ciegas en la IA se compara su conteo con una búsqueda simple de la palabra en la descripción.

## Solo ofertas vigentes, Gemini arreglado y alias unificados

- **Migración 0009:** las vistas materializadas ahora exigen `is_active`: las ofertas cerradas (204 contadas por error) ya no suman a ningún porcentaje. También se ampliaron los rubros no-IT que descarta (energía solar, ingenierías civil/mecánica/eléctrica/química, manufactura, farma).
- **Alias:** variantes como "Experiencia en AWS" o "SQL databases" se fusionaron con `AWS` y `SQL` (`scripts/merge-aliases.sql`) y quedaron como alias para que las próximas clasificaciones las reconozcan.
- **Gemini en el clasificador:** fallaba por dos causas: el esquema JSON era demasiado grande para forzarlo en el servidor de Gemini ("too many states"; ahora se pide JSON, se incluye el esquema como texto y se valida con Pydantic) y el modelo viejo ya no existe. La capa gratis permite solo 20 consultas por día por modelo (y 5 por minuto), así que **no alcanza para vaciar el backlog**: se sigue con Ollama en tandas con pausas para no calentar la placa. `CLASSIFIER_PRIMARY=gemini` y `CLASSIFIER_GEMINI_ONLY=1` quedan como opciones.
- **Prioridad:** la cola clasifica primero las ofertas vigentes de los últimos 90 días, que son las que cuentan.
- **Test del ejemplo:** `shares.test.ts` verifica el ejemplo de 6 ofertas (Python 100%, Inglés 67%, TypeScript 50%); el mismo ejemplo está explicado en `/admin/datos`.

## Roles, "Recomendado para vos" y flujo de entrada

- **Rol por oferta:** cada oferta ya se clasifica en un perfil (backend, devops, data, ml_ai, qa, security...). La IA etiquetaba el 65% como `fullstack`; se endureció el prompt ("elegí el rol MÁS ESPECÍFICO") y la migración 0010 corrige las ya clasificadas cuando el título nombra claramente otro rol.
- **`GET /stats/roles` y página `/roles` (web) + tarjeta en la app:** por rol, las tecnologías más incluidas (% sobre las ofertas del rol), habilidades y certificaciones deducidas del catálogo.
- **`GET /me/role-fit` y "Recomendado para vos" (Cuenta, web y app):** `scoreRoleFit` pondera cada conocimiento del rol por el % de ofertas que lo incluyen y calcula cuánto ya tiene la persona, qué le falta y qué certificación sirve. Con test (`role-fit.test.ts`).
- **Flujo de entrada:** `npm run sync` = importar (descarta por título lo que no es IT) + clasificar con la IA. Una oferta sin clasificar nunca entra al cálculo (las vistas solo leen las `classified` y vigentes).

## Auditoría de recall del clasificador y Perfil comodín por secciones

- **Auditoría (60 ofertas al azar):** se comparó lo que extrajo la IA contra una búsqueda de texto de cada tecnología aprobada. La IA local (7B) encontraba solo ~40% de las tecnologías que aparecen en el texto: copiaba frases enteras ("JavaScript y/o Python", "SQL (PostgreSQL)") que quedaban "sin aprobar" y no contaban. El script es `scripts/audit-recall.mjs`.
- **Corrección (`classification/enrich.ts`):** después de clasificar, se buscan en el texto las tecnologías aprobadas (con alias) que la IA no extrajo y se agregan como requisito, heredando indispensable/deseable de la frase donde estaban. Nombres ambiguos (Go, C, R, Express, Spark, Swift, Excel, Agile) solo entran por alias. `npm run enrich` lo aplica a todo lo ya clasificado; `npm run classify` lo hace al clasificar. Limitación: cuenta cualquier mención (también una incidental), igual que la definición del %.
- **Perfil comodín por secciones:** Tecnologías (en qué especializarte) → Habilidades → Combinaciones ganadoras → Lo que realmente se espera → Evidencia. Cada tipo tiene su propio top (`topByType`), así no se quitan lugares.

## App: avisos que se guardan, globo de ofertas y reconexión

- **Avisos:** la preferencia se guarda en el teléfono (`AsyncStorage`), así el interruptor queda como lo dejaste. En Expo Go no existe el segundo plano: se avisa al abrir la app, al volver a ella y cada 5 minutos con la app abierta; en el APK además corre la tarea periódica. Ya no hay error en Expo Go: se explica la diferencia.
- **Globo en la pestaña Ofertas:** cantidad de ofertas al 100% (`badgeText`: "99+" desde 100, oculto con 0), tomada de `/me/feed` con `CompatibleProvider`.
- **Reconexión:** las lecturas (GET) que fallan por red se reintentan solas 3 veces (1,5 s, 3 s y 5 s) mostrando "Reconectando con el servidor…" antes de dar el error. Los envíos no se reintentan, para no duplicarlos.

## Filtro de roles de gestión y conexión USB (movil)
- **Migración `0011_filtro_gestion.sql`**: las vistas materializadas ahora sacan del cálculo las ofertas con título de gestión
  (manager, lead, director, program/project, analyst, scientist, consultant, principal) y menos de 3 tecnologías aprobadas
  (sin contar Agile/Scrum), más títulos ajenos (product management, risk, compliance, toxicología, hardware).
  Concepto: una *vista materializada* guarda el resultado de una consulta; por eso hay que recrearla al cambiar la regla.
- `non-it-filter.ts` replica la regla de título en la importación (ofertas nuevas se filtran antes de entrar).
- **`scripts/movil-usb.ps1` / `npm run movil`**: `adb reverse` (el celular ve `localhost` de la PC por USB) y abre Expo Go. `-Watch` re-aplica al reconectar.

## Modelo propio de ML, conceptos técnicos y AWS
- Se revirtió el filtro de gestión (migración `0012`): manager/director/product cuentan, porque piden conocimiento técnico.
  Migración `0013`: estructuras de datos, diseño de sistemas, arquitectura de software y patrones de diseño pasan al catálogo (unificando variantes).
- Modelo de ML con scikit-learn: ver `docs/guia-machine-learning.md`. Comandos: `npm run ml:export`, `npm run ml:train`.
- CI/CD descrito con precisión en `docs/ci-cd.md`; despliegue orientado a AWS en `docs/despliegue-aws.md` (AWS 142 ofertas vs Google Cloud 75).
- El celular queda despierto mientras está enchufado por USB: `adb shell svc power stayon usb` (revertir con `svc power stayon false`).

## Insignia de preparación por rol y protección de fuentes vacías
- `packages/shared/src/roles.ts`: `roleReadiness` devuelve "listo" (100% del núcleo del rol: lo indispensable en ≥ 50% de sus ofertas, lo que filtra un ATS, campo `coreMet`), "casi listo" (60–99%) o "todavía no" (<60%), con los mismos cortes que las ofertas. Se muestra bajo cada rol en "Recomendado para vos" (web y móvil).
- `compatibleJobsByRole` (repository.ts): cuenta, por rol, las ofertas vigentes que el usuario cumple al 100% de lo indispensable; si hay alguna, el rol sale "Listo para postularte".
- `import-source.ts`: si una fuente responde sin ninguna oferta, la corrida falla y no se cierra nada (evita borrar todo por una fuente rota).
- `detectUncompared` (packages/shared/src/uncompared.ts): busca en el texto de la oferta lo que el % NO compara (años de experiencia, idioma, título, residencia). El feed lo devuelve en `notCompared` y web/móvil lo muestran bajo cada oferta ("Revisá en la oferta: …"), para que el 100% no se lea como coincidencia total.
- "Pide inglés": el feed devuelve `requiresEnglish` (la oferta tiene "Inglés" como requisito indispensable, sin importar el idioma en que está escrita). Web y móvil muestran una etiqueta naranja "Pide inglés" junto a "Compatible 100%" y un botón "Ocultar las que piden inglés" (filtro en el cliente sobre lo ya cargado).
- El aviso de título distingue tres casos (`detectTitle`): "acepta estudiantes o carrera en curso" (gana si la oferta acepta ambos), "título universitario (o experiencia equivalente)" y "título universitario finalizado". Si el usuario tiene la competencia "Título universitario", el feed adapta el texto; nunca descuenta del %.
- Experiencia: el perfil usa las competencias "N+ años de experiencia" (1+ a 5+ para quien tiene 5). `yearsRequired`/`userYears` (uncompared.ts) comparan lo que pide la oferta con lo del usuario: el aviso dice "pide 3+ años de experiencia ✓ (tenés 5+)". Es detección por texto, no cambia el %.

## Rol FDE, LLMs en el catálogo y curso de AWS
- Migración `0016`: perfil nuevo `fde` (Forward Deployed Engineer); las ofertas con "forward deployed"/FDE en el título pasan a ese rol (`applyTitleRoleRules`, corre después de clasificar). Catálogo aprobado: LLMs, RAG, AI Agents, Prompt Engineering, Bases de datos vectoriales, LangChain, OpenAI API y MCP, con las variantes unificadas como alias.
- Con menos de 30 ofertas un rol muestra "datos insuficientes" (regla del proyecto); FDE tiene ~19 vigentes y crece con la importación diaria.
- Curso gratis "Jornadas Cloud" (Commit Academy: 3 clases, apuntes y certificado del curso, por mail) en el catálogo de recomendaciones para AWS. Es un certificado del curso, no la certificación oficial de AWS.


## Perfil comodín: top 20 de tecnologías y conceptos

- **Qué se tocó:** `apps/api/src/modules/analytics/concepts.ts` (agrupa variantes del catálogo en conceptos: arquitectura, diseño de sistemas, POO, SOLID y patrones, eventos, microservicios), `repository.ts` (`topRequirements`), `packages/shared/src/analytics.ts`, `WildcardTop.tsx` y `page.tsx`.
- **Concepto:** el 100% es el total de ofertas de IT del filtro; cada requisito muestra qué % de esas ofertas lo pide, contando cada oferta una sola vez aunque nombre varias variantes del mismo concepto.
- **Verificación:** Python = 271 de 759 ofertas (36%); en el texto aparece en 295 de 978 y todas están extraídas como requisito, así que no está subestimado. Los conceptos agrupados quedan entre 2% y 12%, por eso no entran al top 20.

## Top 10 de roles y cantidades en vez de porcentajes

- **Qué se tocó:** `topRoles` en `repository.ts` y `packages/shared/src/analytics.ts`; `TopRoles` en `WildcardTop.tsx`; `ShareBar` acepta `count` y `total`; rankings, roles, expectativas y la pantalla de inicio del móvil muestran cantidades.
- **Concepto:** el porcentaje se sigue calculando por dentro (decide qué entra al top, el orden y el largo de la barra), pero en pantalla se muestra la cantidad de ofertas ("Python: 271 ofertas"). Quedan como porcentaje la compatibilidad de cada oferta con el perfil y la cobertura por rol.

## Solo se recomienda lo que cumple el 100% de lo indispensable

- **Qué se tocó:** `Feed.tsx`, `ofertas/page.tsx`, `RoleFitPanel.tsx`, `ofertas.tsx` y `RoleViews.tsx` del móvil, y `packages/shared/src/roles.ts`.
- **Concepto:** un filtro ATS descarta la postulación si falta un requisito indispensable, así que "casi compatible" ya no es una recomendación. Las ofertas de 60–99% se siguen listando, pero como "no recomendadas" y con "Te falta (indispensable): …", sin porcentaje.

## Cach? de 12 horas para los datos p?blicos
- **Qu? se toc?:** `apps/web/src/lib/api.ts`, `apps/web/next.config.ts` y `apps/api/src/app.ts`; se agreg? `ttl-cache.ts` y sus pruebas. La cach? reutiliza resultados y cargas simult?neas, y vence a las 12 horas.
- **Concepto:** guardar c?lculos p?blicos evita consultas repetidas a Neon y despertares de Render. Doce horas permiten refrescar dos veces por d?a sin recalcular en cada visita.
- Los datos personales (`/me/*`, autenticaci?n, feed y tracking) siguen en vivo y no se cachean.

## Extractor de requisitos: aprobar lo frecuente y refinar sin IA

- **Problema medido:** el 89% de los requisitos (13.623 de 15.245) apuntaban a competencias sin aprobar y la vista `mv_job_competency` solo cuenta las aprobadas, así que el análisis perdía casi todo lo que la IA sí había encontrado (Postman, JMeter, Clean Architecture, BigQuery...).
- **`0017_aprobar_competencias_frecuentes.sql`:** aprueba tecnologías y certificaciones que piden al menos 3 ofertas y tienen nombre limpio. No borra ni fusiona nada; guarda los ids en `competency_aprobadas_0017` para poder revertir.
- **`refine.ts` y `run-refine.ts` (`npm run refine`):** refinado determinista, idempotente y sin LLM. Detecta el inglés como requisito (incluidos sus niveles, que se cuentan todos como la competencia "Inglés"), entiende "A o B" / "A/B" / "al menos una de" como UN requisito con alternativas, agrega herramientas del catálogo que la IA no extrajo y corrige indispensable/deseable según la sección del aviso. Se agregó al final de `sync:cloud`.
- **Concepto:** un requisito con alternativas se cumple con cualquiera; por eso unir "Katalon o Selenium" en un solo requisito evita pedirle a la persona algo que no hace falta para pasar el filtro ATS.

## Sincronización diaria sin migraciones automáticas

- **Qué se tocó:** `package.json`, los comentarios de `.github/workflows/sync-diario.yml` y la nueva prueba `apps/api/src/sync-cloud.test.ts`.
- **Concepto:** `db:migrate:prod` queda como comando independiente; `sync:cloud` conserva el orden importación, exportación, entrenamiento, clasificación liviana y refinado, sin aplicar migraciones.
- **Verificación:** typecheck correcto en los cuatro workspaces; 134 tests TypeScript y 8 tests Python pasados. La prueba de regresión comprueba el pipeline y que el workflow no agregue migraciones.

## BUILD 01: fundaciones dark y dashboard IT

- **Qué se tocó:** tokens semánticos en `globals.css`, layout y navegación responsive, y la presentación del dashboard IT. Se agregaron `Card`, `SectionHeader`, `Button` y `Field` como primitives compartidos.
- **Concepto:** una base dark con superficies, bordes, textos y estados semánticos permite renovar las pantallas por etapas sin cambiar datos ni contratos. El menú móvil conserva la consulta de sesión y todas las rutas existentes.
- **Verificación:** typecheck correcto en los cuatro workspaces, 5 tests web pasados y build de producción completado. Chrome a 1440 px y emulación a 390 px verificaron layout, carga/errores, menú móvil, ausencia de overflow horizontal y de errores de hidratación. La API externa respondió “despertando” durante el prerender y el preview; el manejo de errores existente lo mostró correctamente.

## Autenticación obligatoria por sector

- **Qué se tocó:** contratos de usuario, repositorio y rutas de identidad, JWT, formularios web y móvil, navegación y pruebas de autenticación. Se agregó la migración `0018_add_sector.sql` sin aplicarla.
- **Concepto:** elegir un sector en la interfaz no basta; el backend lo valida, lo persiste, comprueba que coincida al ingresar y lo incorpora a los claims firmados de la sesión.
- **Verificación:** typecheck correcto en los cuatro workspaces, 104 tests TypeScript fuente y 8 tests Python aprobados, y build web completado. La migración y el despliegue quedan pendientes.

## Sectores aislados de punta a punta: IT y Administración

- **Qué se tocó:** migración `0019_sectores_admin.sql` (perfiles y competencias con sector, vistas materializadas con `sector` y exclusiones "no es de IT" solo para el sector IT, catálogo de roles y competencias administrativas); contratos compartidos (`sector.ts`, `sectors.ts`, `JobInput.sector`, `StatsFilter.profile` con perfiles de los dos sectores); API (`identity/session.ts`, `tokens.ts` con verificación sincrónica, `app.ts`, `analytics/*`, `recommendation/*`, `ingestion/*`, `classification/*`); web (`lib/api.ts` con funciones de sector que reenvían la cookie, rutas `/administracion`, `/administracion/ranking`, `/administracion/roles`, `/administracion/ofertas`, `/administracion/perfil`, navegación y redirección tras el login).
- **Concepto:** el sector no viaja en un parámetro del cliente: sale del token firmado de la sesión (o del usuario en base para las rutas `/me/*`). Sin sesión se responde IT, que es lo que muestran las páginas públicas. La caché de la API se clavea por sector y, si el pedido tiene sesión, responde `Cache-Control: private, no-store` para que un CDN nunca sirva datos de un sector a otro.
- **Administración con datos reales:** Get on Board tiene categorías administrativas (operations-management, hr, sales, digital-marketing, advertising-media, customer-support, education-coaching). Se importan como `sector = 'admin'` y se clasifican sin IA: el rol sale de reglas por título (`adminProfileFor`) y los requisitos del catálogo del sector. El filtro "esto no es de IT" solo se aplica a IT. El cierre de ofertas es por fuente **y sector**, para que la corrida de Administración no cierre las de IT.
- **Modelo de ML:** el dataset de entrenamiento se filtra a ofertas de IT (`export-dataset.ts`), así los roles administrativos no entran como etiquetas del modelo de IT.
- **Verificación:** typecheck en los cuatro workspaces; 160 tests de API, 21 de shared, 8 de mobile y 6 de web; build de producción con las 17 rutas. Prueba de humo con la base local: sin sesión el ranking devuelve IT, con cookie de Administración devuelve solo ofertas administrativas, los roles cambian de catálogo y el buscador devuelve SAP solo en el sector admin.
- **Despliegue:** `.github/workflows/migrar-produccion.yml` aplica las migraciones a mano con el secreto `DATABASE_URL` (el pipeline diario sigue sin migrar solo). Después se dispara `sync-diario.yml` para importar y clasificar las ofertas administrativas en producción.
