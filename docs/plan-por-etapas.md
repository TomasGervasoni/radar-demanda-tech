# Plan por etapas

Las etapas van **en orden y sin fechas**: se avanza de corrido hasta que todo
funcione. Cada etapa termina con un **entregable demostrable** y se cierra
recién cuando el autor la aprueba, después de verificar que cumple los
[estándares de calidad](estandares-de-calidad.md).

Orden general (del documento de requerimientos): ingesta e IA → API → web →
móvil. Lo marcado como "posterior" queda para después del MVP.

| Etapa | Qué se construye | Entregable demostrable | Cubre |
| --- | --- | --- | --- |
| 1. Cimientos e ingesta | Monorepo con npm workspaces, `packages/shared` con esquemas Zod, tests con Vitest, CI con GitHub Actions, PostgreSQL en Docker con migraciones, importador de **Get on Board** con registro de ejecuciones, API mínima | `npm run import` carga ofertas reales en la base sin duplicarlas; `GET /jobs` las lista con su fuente y enlace original; CI en verde | RF-01 (parcial), RF-02, RN-15, RN-18 |
| 2. Resto de las fuentes | Importadores de **Himalayas**, **Remotive** (máx. 4/día) y **HN "Who is hiring"**; cotizaciones a USD; planificación diaria | Una corrida diaria trae las cuatro fuentes; si una falla las otras siguen y el error queda registrado | RF-01, RF-02, RN-14, RN-16, HU-01 |
| 3. Clasificación con IA | `services/classifier` en Python con interfaz común de proveedor (Ollama por defecto, Gemini de respaldo), validación con esquema, catálogo de competencias con alias | Cada oferta importada queda clasificada con sus competencias de los cuatro tipos; las inválidas quedan "requiere revisión" | RF-03, RF-04, RF-05, RN-01 a RN-03, RN-23, RN-24, HU-02 |
| 4. Analítica y API pública | Vistas materializadas, Perfil comodín, núcleo mínimo, especializaciones, rankings y tendencias; endpoints públicos | La API devuelve el Perfil comodín y el ranking por perfil y país en menos de 1 s | RF-07 a RF-09, RF-18 (público), RN-04 a RN-09, RN-19, RN-28 |
| 5. Web pública | Next.js con el Perfil comodín como portada, panel de demanda y simulador de especializaciones, con SSR y SEO | Un visitante abre la web y ve el Perfil comodín y los rankings con datos reales | CU-04, CU-05, CU-12, HU-04, HU-05, HU-11 (sin cuenta), RNF-10 |
| 6. Cuenta y recomendación ✓ | Registro e inicio de sesión, mis competencias, cobertura, feed (100% y 60–99%), plan de aprendizaje, seguimiento de ofertas | Un usuario se registra, carga sus competencias y ve su avance, su plan y sus ofertas compatibles | RF-10 a RF-14, RF-18, HU-06 a HU-09, HU-11 |
| 7. Admin ✓ | Revisión de importaciones, corrección de clasificaciones, aprobación y fusión de competencias, auditoría | El admin corrige una clasificación y el cambio se refleja en los rankings | RF-06, HU-03 |
| 8. App móvil | Expo con Perfil comodín, feed, seguimiento sin conexión, notificaciones push y APK | La app instalada desde un APK muestra el avance y avisa de una oferta compatible al 100% | RF-15 a RF-17, HU-10 |
| 9. Despliegue y README | AWS (ver docs/despliegue-aws.md; antes Cloud Run) (API, web y clasificador con Gemini), base en la nube con nivel gratis, README en español e inglés | La web pública funciona en una URL y el README explica cómo correr todo | RNF-06, RNF-09 |
| Posterior | Power BI, reporte mensual, fuentes extra, comparación con Stack Overflow, panel "Antes y después de la IA" | — | RF-19 a RF-24 |

## Etapa 1 en pasos chicos

Cada paso termina con `npm run typecheck` y los tests en verde, y un commit.

1. **Monorepo:** `package.json` raíz con workspaces, `tsconfig.base.json`
   compartido, `packages/shared` y `apps/api`.
2. **Tests y CI:** Vitest en los workspaces y un workflow de GitHub Actions que
   corre typecheck y tests.
3. **Base de datos:** `docker-compose.yml` con PostgreSQL, migraciones SQL para
   `source`, `import_run` y `job`, y un script que las aplica.
4. **Importador de Get on Board:** cliente de la API validado con Zod, mapeo a
   nuestra oferta, `UPSERT` por (fuente, id externo) y registro de la
   ejecución.
5. **API mínima:** Fastify con `GET /health` y `GET /jobs`, que devuelve cada
   oferta con su fuente y su enlace original.

## Etapas agregadas después del MVP

| Etapa | Qué se construye | Estado |
| --- | --- | --- |
| 10. Análisis de CV en PDF | Extraer el texto del PDF en el dispositivo y analizarlo con la clave de Gemini de cada usuario (guardada cifrada en su celular); cargar sus competencias y recomendar especialización | ✓ (falta compilar el APK con el selector de archivos) |
| 11. Certificaciones deducidas | Catálogo mantenido de certificaciones ligadas a tecnologías; recomendación por puntaje según lo que piden las ofertas del nivel elegido | ✓ |
