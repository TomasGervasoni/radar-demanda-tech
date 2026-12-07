# Arquitectura

Este documento explica **cómo está armado** el Radar de demanda tech y **por qué**
se eligió cada pieza. Está pensado para poder defender cada decisión en una
entrevista. Los requerimientos completos están en el documento aprobado
(<https://claude.ai/artifact/TSLMzUvnQg3R8daEiK9mg2>).

## Vista general

```mermaid
flowchart LR
    subgraph Fuentes["Fuentes públicas (APIs)"]
        GOB[Get on Board]
        HIM[Himalayas]
        REM[Remotive]
        HN[HN Who is hiring]
    end

    subgraph Monorepo["Monorepo (npm workspaces)"]
        direction TB
        SHARED[["packages/shared<br/>tipos + esquemas Zod"]]
        subgraph API["apps/api (Node.js + TypeScript)"]
            ING[Ingesta<br/>importador diario]
            HTTP[API REST<br/>Fastify]
            MODS[Catálogo · Analítica · Identidad<br/>Recomendación · Seguimiento · Admin]
        end
        CLS["services/classifier<br/>(Python + FastAPI)"]
        WEB["apps/web<br/>(Next.js + React)"]
        MOB["apps/mobile<br/>(React Native + Expo)"]
    end

    subgraph IA["Proveedores de IA (interfaz común)"]
        OLL[Ollama local<br/>qwen2.5-coder:7b]
        GEM[Gemini<br/>nivel gratuito]
    end

    DB[(PostgreSQL<br/>en Docker)]
    PBI[Power BI Desktop]
    SCHED((Planificador<br/>1 vez por día))

    SCHED --> ING
    GOB & HIM & REM & HN --> ING
    ING --> DB
    ING -- "texto de la oferta" --> CLS
    CLS --> OLL
    CLS -. "si Ollama falla" .-> GEM
    CLS -- "JSON validado" --> ING
    HTTP --> MODS --> DB
    WEB -- "HTTP/JSON" --> HTTP
    MOB -- "HTTP/JSON" --> HTTP
    PBI -- "vistas materializadas" --> DB
    SHARED -.-> API & WEB & MOB
```

**Cómo leerlo:** el planificador dispara el importador una vez por día. El
importador trae ofertas de las cuatro APIs, las guarda en PostgreSQL y le pasa
el texto de cada una al clasificador en Python, que le pregunta a la IA qué
competencias pide la oferta. La respuesta se valida y vuelve a la API, que la
guarda. La web y la app móvil nunca tocan la base: le piden todo a la misma API.

## Estructura del repositorio

```
apps/
  api/          # Node.js + TypeScript: ingesta, API REST y lógica de negocio
  web/          # Next.js + React: panel público y web logueada
  mobile/       # React Native + Expo: app móvil
packages/
  shared/       # Tipos y esquemas de validación compartidos (Zod)
services/
  classifier/   # Python + FastAPI: clasificación de ofertas con IA
db/
  migrations/   # Archivos SQL numerados que crean y cambian el esquema
docs/           # Esta documentación
```

## Decisiones y su justificación

### 1. Monorepo con npm workspaces

**Qué es.** Un monorepo es un único repositorio Git que contiene varios
proyectos (la API, la web, la app). Los *workspaces* de npm permiten que esos
proyectos compartan dependencias y se importen entre sí como si fueran paquetes
publicados (`import { JobSchema } from "@radar/shared"`), sin publicarlos.

**Por qué.**
- La web, la app y la API usan **los mismos tipos y validaciones**. Si cambia
  la forma de una oferta, el compilador marca el error en los tres lados a la
  vez, en vez de descubrirlo en producción.
- Un solo `git clone`, un solo `npm install`, un solo CI: más simple para una
  persona sola y más fácil de mostrar en una entrevista.
- npm workspaces viene incluido con npm: **cero herramientas extra** (frente a
  Turborepo o Nx, que suman valor recién con equipos grandes).

**Alternativa descartada.** Repos separados: obligan a publicar el paquete de
tipos o a copiarlo, y se desincronizan.

### 2. `packages/shared`: tipos y esquemas con Zod

**Qué es.** Zod es una biblioteca para describir la forma de un dato (un
*esquema*) y validarlo en tiempo de ejecución. De cada esquema, TypeScript
deduce el tipo automáticamente (`z.infer<typeof JobSchema>`).

**Por qué.** TypeScript solo controla los tipos **mientras programás**; cuando
llega un JSON de una API externa, de la IA o de un formulario, puede tener
cualquier forma. Con Zod se escribe la regla una sola vez y sirve para las dos
cosas: el tipo para el editor y la validación para cuando el programa corre.
Esto cumple RNF-03 ("toda entrada se valida con un esquema compartido antes de
tocar la base").

### 3. API en Node.js + TypeScript con Fastify

**Qué es.** Fastify es un framework para escribir servidores HTTP: define rutas
(`GET /jobs`) y qué hacer cuando llega cada pedido.

**Por qué.**
- TypeScript de punta a punta: el mismo lenguaje en web, móvil y API.
- Fastify tiene buen soporte de tipos, es rápido y valida entradas por ruta.
  Express es más conocido pero más viejo y sin tipos de fábrica.

### 4. Módulos separados dentro de la API

La API se divide en los ocho módulos del documento de requerimientos (Ingesta,
Clasificación, Catálogo, Analítica, Identidad, Recomendación, Seguimiento y
Admin). Cada uno tiene su carpeta, sus tipos y una interfaz pública, y **solo
lee y escribe sus propias tablas** (RNF-05).

**Por qué.** Es un *monolito modular*: se despliega como una sola aplicación
(simple y gratis) pero con límites claros, de modo que cada módulo se puede
entender, testear y, si algún día hiciera falta, separar en su propio servicio.
Arrancar con microservicios sería sobreingeniería para un proyecto de una
persona.

### 5. PostgreSQL en Docker, con SQL y migraciones propias

**Qué es.** PostgreSQL es la base de datos relacional (tablas con relaciones).
Docker la corre dentro de un contenedor, una "caja" aislada con todo lo que
necesita. Una *migración* es un archivo SQL numerado que cambia el esquema
(crear una tabla, agregar una columna); se aplican en orden y quedan anotadas
en la base para no repetirse.

**Por qué.**
- PostgreSQL es la base más usada por desarrolladores (encuesta de Stack
  Overflow) y tiene lo que el modelo necesita: claves compuestas, `UPSERT` para
  no duplicar ofertas (RN-15) y **vistas materializadas** para el panel rápido
  (RNF-07).
- Docker evita instalarla en Windows y garantiza que cualquiera la levante
  igual con un solo comando.
- Se escribe **SQL directo** con la biblioteca `pg` y consultas parametrizadas
  (RNF-04), en vez de un ORM. Así se aprende SQL de verdad, que es lo que se
  pregunta en entrevistas, y no hay "magia" que esconda las consultas.

### 6. Clasificador en Python como servicio aparte

**Qué es.** Un pequeño servidor HTTP (FastAPI) que recibe el texto de una
oferta y devuelve en JSON las competencias que pide, cada una como
indispensable o deseable, más perfil, seniority y modalidad.

**Por qué.**
- Python es el lenguaje estándar del mundo de datos e IA: suma al portfolio.
- Es **sin estado**: no toca la base. Recibe texto y devuelve JSON. Eso lo hace
  fácil de testear y de desplegar, y respeta que los módulos no lean tablas
  ajenas. Quien guarda el resultado es la API.
- La respuesta se valida **dos veces**: con Pydantic en Python y con el esquema
  Zod compartido al volver a la API. Una respuesta inválida nunca llega a la
  base (HU-02).

### 7. Interfaz común de proveedor de IA (Ollama por defecto, Gemini de respaldo)

**Qué es.** Una *interfaz* es un contrato: "todo proveedor de IA tiene un
método `classify(texto)` que devuelve una clasificación". Ollama y Gemini son
dos implementaciones de ese contrato.

**Por qué.** El resto del código depende del contrato, no de un proveedor
concreto. Cambiar de uno a otro, o agregar un tercero, es configuración. En la
PC se usa Ollama (gratis y sin internet); si no responde en 60 s se usa Gemini
(RF-04). En la nube, donde no hay GPU, se usa Gemini.

### 8. Web con Next.js

**Qué es.** Next.js es un framework sobre React que genera las páginas en el
servidor (*SSR*), además de manejar las rutas.

**Por qué.** El panel público tiene que aparecer en buscadores (RNF-10): una
página generada en el servidor llega a Google ya con su contenido. También es
el framework de React más pedido en ofertas.

### 9. Móvil con React Native + Expo

**Qué es.** React Native usa el mismo modelo de componentes de React pero
genera apps nativas. Expo resuelve la compilación, el APK y las notificaciones
push sin cuentas de tienda (RF-17).

**Por qué.** Reutiliza lo aprendido en React y los tipos de `packages/shared`.
La app va después del MVP web + API.

### 10. Importador programado

**Qué es.** Un script (`npm run import`) que consulta cada fuente, respeta sus
límites (por ejemplo, Remotive como máximo 4 veces por día) y registra cada
ejecución (RF-02).

**Por qué.** La carga es 100% automática. En la PC se dispara con el
Programador de tareas de Windows; en la nube, con Cloud Scheduler sobre un job
de Cloud Run, ambos gratis en este volumen. Si una fuente falla, las otras
siguen (HU-01).

### 11. Tests y CI

- **Vitest** para TypeScript (API, shared, web) y **pytest** para Python.
  Vitest es rápido, entiende TypeScript sin configuración y tiene la misma API
  que Jest, el más conocido.
- **GitHub Actions** corre typecheck y tests en cada push (RNF-08). Ningún
  cambio se da por terminado si no pasa.

### 12. Despliegue y costo cero

- **Google Cloud Run** para la API, la web y el clasificador: cobra por uso y
  tiene un nivel gratuito amplio.
- **Base en la nube:** pendiente de decidir entre proveedores con nivel gratis
  (por ejemplo Neon o Supabase); Cloud SQL no tiene nivel gratuito.
- **Power BI Desktop** (gratis) se conecta a las vistas materializadas. Va
  después del MVP.

## Ejecución de TypeScript sin paso de compilación en desarrollo

Node.js 24 entiende TypeScript directamente: borra las anotaciones de tipos y
ejecuta el resto (*type stripping*). Por eso en desarrollo se corre
`node archivo.ts` sin compilar, y los imports relativos se escriben con la
extensión real `.ts`. El compilador (`tsc`) se usa para **chequear tipos**
(`npm run typecheck`) y, al compilar, reescribe esas extensiones a `.js`
(`rewriteRelativeImportExtensions`).

## Consideraciones legales de las fuentes

Cada importador cumple los términos de su fuente (atribución, enlace al
original, límites de pedidos). El `robots.txt` de Get on Board, revisado el
7/12/2026, permite el acceso (`Allow: /`) y declara `ai-train=no`: el Radar
**no entrena modelos** con sus datos; la IA solo extrae los requisitos de cada
oferta para contarlos.
