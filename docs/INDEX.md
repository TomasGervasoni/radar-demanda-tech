# Índice del código

Generado con `node scripts/index-codigo.mjs`. Leé esto antes de abrir archivos.

## packages/shared/src

- `admin.ts` Esquema para ImportRun · `ImportRunSchema, ImportRun, PendingCompetencySchema, PendingCompetency, ApproveCompetencySchema, ApproveCompetency, MergeCompetencySchema, MergeCompetency, …`
- `analytics.ts` Umbrales de las reglas de negocio (configurables). · `THRESHOLDS, StatsFilterSchema, StatsFilter, CompetencyRefSchema, ShareItemSchema, ShareItem, CertificationSuggestionSchema, CertificationSuggestion, …`
- `applications.test.ts` 
- `applications.ts` Postulaciones con cualquier IA, sin APIs ni credenciales: la app arma un prompt con las ofertas, el usuario lo · `ApplyStatusSchema, ApplyStatus, ApplyResultSchema, ApplyResult, ApplyResultsSchema, ApplyResults, ApplyOutcomeSchema, ApplyOutcome, …`
- `classification.ts` Contrato entre el clasificador (Python) y la API (Node). · `PROFILES, ProfileSchema, Profile, ADMIN_PROFILES, AdminProfileSchema, AdminProfile, SectorProfileSchema, SectorProfile, …`
- `cv.test.ts` 
- `cv.ts` Importación del perfil desde el CV SIN darle nada sensible a la app: el usuario copia un prompt, lo pega · `CvImportInputSchema, CvImportInput, CvImportResultSchema, CvImportResult, CvJsonSchema, CvJson, buildCvPrompt, parseCvJson, …`
- `index.ts` Punto de entrada del paquete compartido: todo lo que se exporta acá se puede
- `job.test.ts` Borrador generado con Ollama (qwen2.5-coder:7b) y corregido a mano:
- `job.ts` Esquemas de una oferta de trabajo, compartidos por la API, la web y la app. · `SOURCE_SLUGS, SourceSlugSchema, SourceSlug, SenioritySchema, Seniority, WorkModeSchema, WorkMode, JobTypeSchema, …`
- `plan-text.test.ts` 
- `plan-text.ts` Frase del plan de aprendizaje según el tipo de competencia: la experiencia no se "aprende" ni el portfolio se · `planPhrase`
- `roles.test.ts` 
- `roles.ts` Un rol (perfil) del mercado: qué conocimientos lo definen y qué certificaciones sirven para entrar. · `MarketRoleSchema, MarketRole, RolesReportSchema, RolesReport, RoleFitSchema, RoleFit, RoleFitReportSchema, RoleFitReport, …`
- `sector.ts` Sectores aislados de la plataforma: IT y Administración. · `SectorSchema, Sector`
- `sectors.ts` Roles que se analizan en cada sector. El panel público (IT) no cambia; el panel de · `SECTOR_PROFILES, ADMIN_ROLE_NAMES`
- `status.ts` Estado del entorno de desarrollo y consumo de las IAs, para el panel de supervisión. · `StatusCheckSchema, StatusCheck, AiUsageSchema, AiUsage, StatusSchema, Status, DataAuditSchema, DataAudit`
- `uncompared.test.ts` 
- `uncompared.ts` El % de coincidencia solo compara palabras clave (tecnologías, habilidades, etc. indispensables). · `TITLE_ACCEPTS_STUDENTS, TITLE_OR_EQUIVALENT, TITLE_REQUIRED, detectTitle, detectUncompared, yearsRequired, userYears`
- `user.ts` Registro e inicio de sesión (HU-06). bcrypt usa como máximo 72 bytes. · `CredentialsSchema, Credentials, RoleSchema, PreferencesSchema, Preferences, MeSchema, Me, UserCompetencyInputSchema, …`

## apps/api/src

- `app.test.ts` Cada buildApp conserva un caché aislado para los datos públicos.
- `app.ts` Lo que la API necesita de afuera. Se inyecta para poder testear sin base de datos. · `AppDeps, BuildAppOptions, buildApp`
- `db/migrate.ts` Aplica en orden los archivos de db/migrations que todavía no se aplicaron.
- `db/pool.ts` Pool de conexiones a PostgreSQL: reutiliza conexiones en vez de abrir una por consulta. · `createPool`
- `index.ts` Cookies para la sesión web y límite de intentos solo en las rutas que lo piden (global: false).
- `modules/admin/audit.ts` Métricas del modelo propio de ML, pedidas al clasificador; null si no responde o no está entrenado. · `dataAudit`
- `modules/admin/repository.ts` Módulo de Administración. Es el único que cruza módulos a propósito: corrige datos de · `listImportRuns, listPendingCompetencies, approveCompetency, mergeCompetency, rejectCompetency, listReviewJobs, jobRequirements, replaceRequirements, …`
- `modules/admin/routes.test.ts` 
- `modules/admin/routes.ts` Rutas del admin (RF-06, HU-03). El rol se verifica en el servidor en cada pedido. · `registerAdminRoutes`
- `modules/analytics/certifications.test.ts` 
- `modules/analytics/certifications.ts` Catálogo mantenido a mano de certificaciones reales. Las ofertas casi nunca las nombran, así que · `CatalogCertification, CERTIFICATION_CATALOG, TechShare, recommendCertifications`
- `modules/analytics/concepts.test.ts` 
- `modules/analytics/concepts.ts` Conceptos de ingeniería que agrupan variantes frecuentes del catálogo. · `CONCEPTS, TEXT_CONCEPTS, CONCEPT_COVERED_BY, coveredByForConcept, textConcepts, conceptOf`
- `modules/analytics/education.ts` Formación pedida en las ofertas. Se detecta con expresiones regulares sobre la descripción · `educationReport`
- `modules/analytics/filters.test.ts` Tests generados por Ollama (qwen2.5-coder:7b), revisados por Claude.
- `modules/analytics/filters.ts` Arma el WHERE parametrizado para las vistas de analítica. Función pura: se testea sin base. · `buildFilters, isInsufficient`
- `modules/analytics/repository.test.ts` 
- `modules/analytics/repository.ts` Módulo de Analítica: solo lee las vistas materializadas. · `buildTopRoles, sampleSize, competencyCounts, mergeTextConceptCounts, wildcardProfile, ranking, trend, dataStatus, …`
- `modules/analytics/role-names.ts` Nombre legible de cada perfil; "other" no participa en el ranking de roles. · `ROLE_NAMES`
- `modules/analytics/roles.test.ts` 
- `modules/analytics/roles.ts` Nombre legible de cada rol. "other" no es un rol: queda afuera del reporte. · `rolesReport`
- `modules/analytics/shares.test.ts` Independientes: la suma supera 100%.
- `modules/analytics/shares.ts` Referencia del cálculo del Perfil comodín: el porcentaje de una competencia es la cantidad de · `competencyShares`
- `modules/analytics/ttl-cache.test.ts` 
- `modules/analytics/ttl-cache.ts` Caché en memoria con vencimiento y deduplicación de cargas simultáneas. · `TtlCache, createTtlCache, cached`
- `modules/catalog/repository.test.ts` 
- `modules/catalog/repository.ts` Módulo de Catálogo: dueño de profile, competency y competency_alias. · `aliasKey, resolveCompetency, profileIdBySlug`
- `modules/classification/client.ts` Cliente HTTP del clasificador en Python. La respuesta se vuelve a validar con el · `classifyJob`
- `modules/classification/enrich.test.ts` 
- `modules/classification/enrich.ts` Enriquecimiento determinista de la clasificación. La IA local (7B) a veces copia frases enteras · `TechMatcher, buildMatcher, findMentions, loadMatchers, enrichJob`
- `modules/classification/export-dataset.ts` `npm run ml:export`: vuelca las ofertas de IT ya clasificadas a data/ml/dataset.jsonl (una por línea) para
- `modules/classification/light.test.ts` 
- `modules/classification/light.ts` Clasificación liviana, sin LLM: el rol lo decide el modelo de ML propio y las tecnologías salen de buscar en el · `REQUIRED_HEADER, NICE_HEADER, Kind, kindForMention, LightResult, adminProfileFor, techKinds, saveLight`
- `modules/classification/refine.test.ts` 
- `modules/classification/refine.ts` Detecta menciones de inglés que expresan nivel o capacidad requerida. · `RequirementKind, detectEnglish, findAlternatives, refineKind`
- `modules/classification/repository.test.ts` 
- `modules/classification/repository.ts` Módulo de Clasificación: escribe requirement, requirement_option y los campos de IA de job. · `PendingJob, pendingJobs, countPending, saveClassification, markNeedsReview, applyTitleRoleRules`
- `modules/classification/run-classify-light.ts` `npm run classify:light`: clasifica TODAS las ofertas pendientes sin LLM.
- `modules/classification/run-classify.ts` `npm run classify [-- cantidad]`: clasifica ofertas pendientes con el servicio en Python.
- `modules/classification/run-enrich.ts` `npm run enrich`: aplica el enriquecimiento a todas las ofertas ya clasificadas (se puede repetir sin duplicar).
- `modules/classification/run-refine.ts` Las competencias que aprobó la migración 0017 por frecuencia incluyen nombres genéricos ("Cloud", "Security", "Web"):
- `modules/identity/make-admin.ts` Uso: npm run make-admin -- email@ejemplo.com. Da rol de admin a una cuenta existente.
- `modules/identity/repository.ts` Módulo de Identidad: dueño de app_user, session y login_attempt. · `createUser, findUserByEmail, findUserById, updatePreferences, recentFailures, recordFailure, clearFailures, createSession, …`
- `modules/identity/routes.test.ts` 
- `modules/identity/routes.ts` RNF-02: el servidor verifica la sesión y el rol en cada endpoint protegido. · `requireUser, registerIdentityRoutes`
- `modules/identity/seed-profile.ts` Uso: npm run seed-profile -- email@ejemplo.com
- `modules/identity/session.ts` Sesión validada de un pedido: sale del token de la cookie (web) o del encabezado · `readSession, requestSector`
- `modules/identity/tokens.test.ts` Firma a mano un JWT HS256 para probar algoritmo y vencimiento con una firma válida.
- `modules/identity/tokens.ts` Tokens de sesión (RNF-01): · `ACCESS_TTL_SECONDS, REFRESH_TTL_DAYS, AccessClaims, signAccessToken, verifyAccessToken, verifyAccessTokenSync, newRefreshToken, hashToken`
- `modules/ingestion/exchange-rates.test.ts` Tests generados por Ollama (qwen2.5-coder:7b), revisados por Claude.
- `modules/ingestion/exchange-rates.ts` Cotizaciones de ExchangeRate-API (gratis, requiere atribución, no se redistribuyen). · `EXCHANGE_RATE_API, RatesResponseSchema, fetchUsdRates, HOURS_PER_MONTH, toMonthlyUsd`
- `modules/ingestion/html.ts` Convierte HTML simple de una oferta a texto plano legible (sin etiquetas). · `htmlToText`
- `modules/ingestion/import-source.test.ts` 
- `modules/ingestion/import-source.ts` Importa una fuente y registra la ejecución (RF-01, RF-02). · `importSource`
- `modules/ingestion/non-it-filter.test.ts` 
- `modules/ingestion/non-it-filter.ts` Descarta por título las ofertas que claramente no son de IT (ventas, marketing, RR. HH., · `looksNonIt`
- `modules/ingestion/repository.test.ts` 
- `modules/ingestion/repository.ts` Acceso a las tablas del módulo de Ingesta: source, import_run y job. · `getSourceId, startImportRun, RunCounts, finishImportRun, upsertJob, closeUnseenJobs, ListJobsParams, listJobs, …`
- `modules/ingestion/run-import.ts` `npm run import` corre todas las fuentes, o solo las pedidas: `npm run import -- hn remotive`.
- `modules/ingestion/source-adapter.ts` Contrato que cumple cada fuente. El importador genérico no conoce ninguna API: · `USER_AGENT, sleep, fetchJson, SourceAdapter`
- `modules/ingestion/sources/getonboard.test.ts` Oferta inventada con la misma forma que devuelve la API (no se copian avisos reales).
- `modules/ingestion/sources/getonboard.ts` Importador de Get on Board (https://www.getonbrd.com/api/v0). · `GETONBOARD_API, GETONBOARD_CATEGORIES, GETONBOARD_ADMIN_CATEGORIES, GetOnBoardRawJob, GetOnBoardPageSchema, parseRawJob, toJobInput, pageUrl, …`
- `modules/ingestion/sources/himalayas.test.ts` Tests generados por Ollama (qwen2.5-coder:7b), revisados y corregidos por Claude.
- `modules/ingestion/sources/himalayas.ts` Importador de Himalayas (https://himalayas.app/jobs/api). · `HIMALAYAS_API, HimalayasPageSchema, parseRawJob, toJobInput, pageUrl, himalayasAdapter`
- `modules/ingestion/sources/hn.test.ts` Tests generados por Ollama (qwen2.5-coder:7b), revisados y corregidos por Claude.
- `modules/ingestion/sources/hn.ts` Importador de Hacker News (https://hacker-news.firebaseio.com/v0). · `HN_API, parseRawJob, toJobInput, hnAdapter`
- `modules/ingestion/sources/remotive.test.ts` Tests generados por Ollama (qwen2.5-coder:7b), revisados y corregidos por Claude.
- `modules/ingestion/sources/remotive.ts` Importador de Remotive (https://remotive.com/api/remote-jobs). · `REMOTIVE_API, RemotiveResponseSchema, parseRawJob, toJobInput, remotiveAdapter`
- `modules/recommendation/progress.test.ts` Borrador de Ollama corregido: faltaban campos de los tipos y las expectativas no seguían la regla.
- `modules/recommendation/progress.ts` RN-20 / RN-21: compara el Perfil comodín con lo que el usuario ya tiene. · `buildProgress`
- `modules/recommendation/repository.test.ts` 
- `modules/recommendation/repository.ts` Módulo de Recomendación: dueño de user_competency. Lee requisitos y catálogo por SQL de solo lectura. · `listUserCompetencies, replaceUserCompetencies, approvedNames, addUserCompetenciesByName, searchCompetencies, compatibleJobsByRole, feed, unlocks, …`
- `modules/recommendation/role-fit.test.ts` 
- `modules/recommendation/role-fit.ts` Encaje de una persona con un rol: de lo que define al rol (sus tecnologías y habilidades más · `scoreRoleFit, rankRoleFits`
- `modules/recommendation/routes.test.ts` 
- `modules/recommendation/routes.ts` Ofertas reales de cada rol que el usuario ya cumple al 100%: si hay alguna, está listo para postularse a ese rol. · `registerRecommendationRoutes`
- `modules/status/cli.ts` 
- `modules/status/collect.test.ts` 
- `modules/status/collect.ts` Lee el uso de IAs desde el archivo de logs de JSONL. · `readUsage, collectStatus`
- `sync-cloud.test.ts` La sincronización diaria no debe aplicar migraciones ni cambiar el orden del pipeline.

## apps/web/src

- `app/admin/datos/page.tsx` `metadata`
- `app/admin/estado/page.tsx` `metadata`
- `app/admin/page.tsx` `metadata`
- `app/administracion/ofertas/page.tsx` Feed privado del sector Administración. · `metadata`
- `app/administracion/page.tsx` Dashboard privado del sector Administración. · `metadata`
- `app/administracion/perfil/page.tsx` Perfil privado del sector Administración. · `metadata`
- `app/administracion/ranking/page.tsx` Ranking privado con los perfiles del sector Administración. · `metadata`
- `app/administracion/roles/page.tsx` Roles privados del sector Administración. · `metadata`
- `app/cuenta/page.tsx` `metadata`
- `app/layout.tsx` SEO (RNF-10): título y descripción en cada página, renderizada en el servidor. · `metadata`
- `app/ofertas/page.tsx` `metadata`
- `app/page.tsx` Portada: el Perfil comodín (CU-12, HU-11 sin cuenta).
- `app/perfil/page.tsx` `metadata`
- `app/ranking/page.tsx` Panel público: ranking por perfil, tipo, país y modalidad (CU-04, HU-04). · `metadata`
- `app/roles/page.tsx` Un rol es el tipo de puesto (DevOps, Datos, QA...). Cada oferta se clasifica en uno. · `metadata`
- `components/AdminGate.tsx` Evita mostrar una página de administración si la sesión no tiene rol admin. · `AdminGate`
- `components/AdminPanel.tsx` El rol se verifica en la API en cada pedido; acá solo evitamos mostrar un panel que va a fallar. · `AdminPanel`
- `components/AdminTables.tsx` Borrador de Ollama corregido: usaba OkSchema como función, redefinía el esquema de auditoría · `ImportRuns, AuditLog`
- `components/ApplyTools.tsx` Dos acciones para trabajar con cualquier IA (sin APIs ni credenciales): copiar las ofertas con un prompt y pegar · `ApplyTools`
- `components/AuthForm.tsx` Borrador de Ollama corregido: el try/catch quedaba afuera de la transición (los errores · `AuthForm`
- `components/Button.tsx` Botón nativo con las variantes visuales compartidas. · `Button`
- `components/Card.tsx` Superficie semántica para agrupar contenido relacionado. · `Card`
- `components/CompetencyGroups.tsx` Borrador generado por Ollama (qwen2.5-coder:7b), corregido por Claude. · `CompetencyGroups`
- `components/CvImport.tsx` Importar el perfil desde el CV sin dar claves ni mandar el CV a nuestro servidor: el usuario copia el prompt, · `CvImport`
- `components/DataAuditPanel.tsx` Barra horizontal proporcional a `max`, con el número absoluto al lado. · `DataAuditPanel`
- `components/DataStatusBanner.tsx` Procedencia y actualización de los datos visibles en el panel. · `DataStatusBanner`
- `components/DonateFooter.tsx` Bloque discreto al final de cada página. Solo aparece si NEXT_PUBLIC_DONATE_URL está configurada. · `DonateFooter`
- `components/EducationPanel.tsx` Formación que piden las ofertas, combinaciones ganadoras (con filtro) y claves del éxito. · `EducationPanel`
- `components/ErrorMessage.tsx` Heurística 9: el error en lenguaje claro, con qué hacer. · `ErrorMessage`
- `components/Expectations.tsx` Interpretación (no es un dato medido): qué suele evaluarse de verdad en la entrevista técnica. · `Expectations`
- `components/Feed.tsx` (Vercel instala con package-lock.json sincronizado.) Borrador de Ollama corregido: "Ver más" reemplazaba la lista en vez de agregar, usaba · `Feed`
- `components/Field.tsx` Etiqueta visible y contenedor común para controles de formulario. · `Field`
- `components/FilterForm.tsx` `FilterForm`
- `components/MyProfile.tsx` Borrador de Ollama corregido: usaba alert() en vez de estado visible, el debounce no se · `MyProfile`
- `components/Owned.tsx` Ids de las competencias que la persona ya cargó. Vacío si no hay sesión (la página sigue siendo pública). · `OwnedProvider, useOwned, useOwnedNames`
- `components/PendingCompetencies.tsx` Borrador de Ollama corregido: redefinía los esquemas compartidos, usaba esquemas como tipos · `PendingCompetencies`
- `components/RankingList.tsx` Lista del ranking con el avance personal cuando hay una sesión iniciada. · `RankingList`
- `components/ReviewJobs.tsx` HU-03: el admin corrige los requisitos que la IA extrajo de una oferta. · `ReviewJobs`
- `components/RoleFitPanel.tsx` "Recomendado para vos": en qué roles encajan mejor las competencias cargadas. · `RoleFitPanel`
- `components/SectionHeader.tsx` Encabezado común para secciones de contenido analítico. · `SectionHeader`
- `components/SectorSessionNotice.tsx` Aviso para una visita sin sesión válida al panel de Administración. · `MissingSectorSessionNotice, ItSectorSessionNotice`
- `components/ShareBar.tsx` Barra proporcional para una cantidad o participación real de ofertas. · `ShareBar`
- `components/SkeletonList.tsx` `SkeletonList`
- `components/StatusPanel.tsx` `StatusPanel`
- `components/UserNav.tsx` Navegación pública y privada; la sesión se vuelve a consultar al cambiar de página. · `UserNav`
- `components/WildcardTop.tsx` Una sección del Perfil comodín con su propio top. Con sesión marca lo que ya tenés y resalta lo que falta. · `TypeSection, TopRequirements, TopRoles`
- `lib/api.ts` Acceso a la API desde el servidor de Next. Cada respuesta se valida con el esquema · `ApiError, getWildcardProfile, getRanking, getDataStatus, getEducation, getRoles, getSessionUser, getSectorWildcardProfile, …`
- `lib/client.ts` Llamadas a la API desde el navegador. Van a /api/*, que Next reescribe hacia la API · `ApiError, AuthResponseSchema, OkSchema, apiFetch`
- `lib/filters.test.ts` Tests generados por Ollama (qwen2.5-coder:7b), revisados por Claude.
- `lib/filters.ts` Nombres en español para mostrar (heurística 2: el lenguaje del usuario). · `PROFILE_LABELS, PROFILE_OPTIONS, ADMIN_PROFILE_OPTIONS, parseFilters`
- `lib/hints.ts` Frase corta con las tecnologías para empezar. · `specializeHint`

## apps/mobile/src

- `app/_layout.tsx` 
- `app/cuenta.tsx` Borrador de Ollama corregido: tragaba todos los errores (catch vacío con any), los textos del
- `app/index.tsx` Inicio: el Perfil comodín (público) y, con sesión, el avance del usuario hacia él.
- `app/ofertas.tsx` Feed: muestra ofertas donde se cumplen todos los requisitos indispensables.
- `components/ApplyTools.tsx` Copiar las ofertas para tu IA y pegar el JSON de resultados (sin APIs ni credenciales). Con vista previa y confirmación. · `ApplyTools`
- `components/CompetencyEditor.tsx` Agregar y quitar competencias del perfil a mano. Cada cambio se guarda al instante (con estado visible). · `CompetencyEditor`
- `components/ConnectionBanner.tsx` Siempre a la vista: si hay conexión, si hay cambios esperando y cuándo se sincronizó. · `ConnectionBanner`
- `components/CvImport.tsx` Importar el perfil desde el CV sin claves ni mandar el CV a nuestro servidor: se copia el prompt, se usa con el CV · `CvImport`
- `components/DonateFooter.tsx` Bloque discreto al final de cada pantalla. Solo aparece si EXPO_PUBLIC_DONATE_URL está configurada. · `DonateFooter`
- `components/ErrorBox.tsx` Error para el usuario: siempre un mensaje claro en español. En desarrollo (__DEV__) se suma un · `ErrorBox, describeError`
- `components/RoleViews.tsx` Qué define a cada rol (sus conocimientos más incluidos) y las certificaciones que sirven para entrar. · `RolesCard, RoleFit`
- `components/theme.ts` `colors, common`
- `lib/alerts.ts` RF-17 / HU-10: aviso de ofertas compatibles al 100%. En vez de un servidor de push (que · `ALERT_TASK, IN_EXPO_GO, checkNewCompatibleJobs, alertsPreference, EXPO_GO_NOTE, useAlerts`
- `lib/api.ts` Cliente de la API para el móvil. A diferencia de la web no hay cookies: los tokens viajan · `API_URL, ApiError, AuthResponseSchema, OkSchema, saveTokens, clearTokens, hasSession, isReconnecting, …`
- `lib/badge.test.ts` 
- `lib/badge.ts` Texto del globo de la pestaña: "99+" si pasa de 99 para no ocupar más dígitos; null (oculto) si es 0. · `badgeText`
- `lib/compatible.tsx` Cantidad de ofertas compatibles al 100% (globo de la pestaña Ofertas). Se actualiza al abrir la app, al volver · `CompatibleProvider, useCompatible`
- `lib/connection.tsx` Estado de conexión y sincronización (Nielsen: visibilidad del estado). Si no hay red, el · `ConnectionProvider, useConnection`
- `lib/offline.test.ts` Borrador de Ollama corregido: usaba estados de seguimiento inexistentes y mocks sin importar.
- `lib/offline.ts` Funcionamiento sin conexión (RF-16). Recibe el almacenamiento por parámetro (en la app es · `KeyValueStore, QUEUE_KEY, saveCache, readCache, TrackingChange, readQueue, enqueue, flushQueue, …`
- `lib/session.tsx` Estado de la sesión compartido por todas las pantallas (patrón Context de React). · `SessionProvider, useSession`
- `lib/useCachedFetch.ts` Muestra primero la copia guardada (instantánea y sin red) y después la actualiza desde la API. · `useCachedFetch, formatDate`

## services/classifier/app

- `__init__.py` 
- `main.py` CLASSIFIER_PRIMARY=gemini: usa Gemini primero (nube, sin calentar la GPU) y Ollama de respaldo.
- `models.py` Modelos Pydantic: el mismo contrato que ClassificationSchema en packages/shared (Zod).
- `providers.py` Salida estructurada: Ollama obliga al modelo a respetar el esquema JSON.
- `second_opinion.py` Segunda opinión del modelo propio (scikit-learn): predicción rápida y barata, sin IA generativa.

## db/migrations

- `0001_ingesta.sql` Etapa 1: tablas del módulo de Ingesta (ver modelo de datos de los requerimientos).
- `0002_cotizaciones.sql` RN-14: sueldos en moneda original y en USD mensual.
- `0003_clasificacion.sql` Etapa 3: módulo de Catálogo (perfiles, competencias, alias) y requisitos de cada oferta.
- `0004_catalogo_inicial.sql` Catálogo inicial de competencias aprobadas (borrador de Ollama, revisado y completado por Claude).
- `0005_analitica.sql` Etapa 4: módulo de Analítica. Una vista materializada "aplana" ofertas y competencias:
- `0006_identidad.sql` Etapa 6: módulos de Identidad, Recomendación y Seguimiento.
- `0007_admin.sql` Etapa 7: administración. Corrección manual de clasificaciones y auditoría (RF-06, HU-03).
- `0008_solo_it.sql` Las ofertas que no son de IT no deben sumar a ningún porcentaje. Se excluyen de las dos vistas:
- `0009_solo_vigentes.sql` Solo ofertas VIGENTES entran a los cálculos: las cerradas ya no se piden, así que no deben sumar
- `0010_roles_por_titulo.sql` La IA etiquetaba casi todo como "fullstack" (65% de las ofertas). Para las ya clasificadas se corrige el rol
- `0011_filtro_gestion.sql` Filtro de roles de gestión / no ingeniería. Una oferta con título de gestión (manager, lead, director,
- `0012_revierte_filtro_gestion.sql` Revierte el filtro de gestión (0011): las ofertas de manager/director/product SÍ cuentan, porque piden conocimiento
- `0013_conceptos_tecnicos.sql` Conceptos técnicos que piden también los puestos de gestión (manager, director, product): estructuras de
- `0014_nota_seguimiento.sql` Nota opcional del seguimiento de una oferta (por qué se descartó, cómo se postuló...). La completa la IA del
- `0015_clasificacion_por_reglas.sql` Clasificación liviana (sin LLM) para la importación automática en la nube: el catálogo por texto + el modelo de ML
- `0016_rol_fde_y_llms.sql` Crea el rol FDE y las competencias aprobadas de IA generativa.
- `0017_aprobar_competencias_frecuentes.sql` Aprueba competencias frecuentes y de nombre limpio para que mv_job_competency las incluya; hoy se pierde el 89% de los requisitos (13.623 de 15.245) porque apuntan a competencias sin aprobar.
- `0018_add_sector.sql` Sectores aislados: IT y Administración.
- `0019_sectores_admin.sql` Aislamiento por sector (IT / Administración) del catálogo y de las vistas de analítica.

## scripts

- `audit-recall.mjs` Auditoría de recall: compara las tecnologías que extrajo la IA contra una búsqueda de texto de todas las
- `codex-task.sh` !/usr/bin/env bash
- `gemini-task.sh` !/usr/bin/env bash
- `import-diario.ps1` Importación diaria (la dispara el Programador de tareas de Windows a las 6:00).
- `index-codigo.mjs` Genera docs/INDEX.md: cada archivo de código con la primera línea de su comentario principal.
- `log-ia.mjs` Registra una llamada a una IA de programación en data/logs/ia-usage.jsonl (no se versiona).
- `merge-aliases.sql` 
- `ml-train.mjs` `npm run ml:train`: entrena el modelo propio con el Python del entorno virtual del clasificador.
- `movil-usb.ps1` >
- `ollama-gen.sh` !/usr/bin/env bash
