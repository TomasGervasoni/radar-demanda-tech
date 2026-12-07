# Guía de aprendizaje del Radar de Demanda Tech

¡Hola, Tomás! Esta guía está pensada especialmente para vos. Aunque estés dando tus primeros pasos en la programación, este proyecto es tuyo y acá vas a entender cómo se conecta cada pieza sin rodeos ni jerga innecesaria. Cada vez que aparezca un término técnico por primera vez, lo vamos a explicar con una frase simple y una analogía de la vida cotidiana.

---

## 1. Cómo usar esta guía

Pensa en tu proyecto como en un edificio de varios pisos: no podés construir el techo sin las paredes, ni las paredes sin los cimientos. Por eso, vamos a leer y explorar el código **de abajo hacia arriba** (desde la base de datos hasta las pantallas que ve el usuario).

Por cada capa, te proponemos un orden de lectura de 3 a 6 archivos reales de tu repositorio. Abrí tu editor (como VS Code) y seguí este orden:

1. **Capa 1: Base de datos y SQL** (Los cimientos donde se guarda todo).
2. **Capa 2: Datos compartidos y validación** (Las reglas de juego que todos respetan).
3. **Capa 3: API en Node.js** (El motor o "cerebro administrativo" que procesa todo).
4. **Capa 4: Clasificador en Python** (El especialista en inteligencia artificial).
5. **Capa 5: Web con React y Next.js** (La fachada y recepción para la computadora).
6. **Capa 6: App móvil con React Native** (La sucursal para llevar en el celular).

---

## 2. Las capas de tu proyecto

### a) Base de datos y SQL (`db/migrations`)
* **Qué hace esta capa:** Es el archivador gigante y ordenado donde se guarda la información de forma permanente (las ofertas de trabajo, los usuarios, las competencias). Si la base de datos se apaga, la información no se pierde; queda guardada en tablas (como planillas de Excel organizadas).
* **Concepto clave:** *Migración* (un plano o receta ordenada con números que le dice a la base de datos cómo armarse y modificarse paso a paso).

| Archivo | Qué hace | Concepto que usa |
| :--- | :--- | :--- |
| `db/migrations/0001_ingesta.sql` | Crea las tablas para guardar las ofertas de trabajo y las fuentes de donde provienen. | Tablas relacionales y columnas. |
| `db/migrations/0003_clasificacion.sql` | Crea el catálogo de perfiles y tecnologías (ej. React, Python) y los requisitos de cada oferta. | Llaves foráneas (`FOREIGN KEY`) para conectar tablas. |
| `db/migrations/0005_analitica.sql` | Crea dos "vistas materializadas" (tablas resumen ya calculadas) para que los rankings y estadísticas vuelen de velocidad. | Vista materializada (fotografía rápida de datos complejos). |
| `db/migrations/0006_identidad.sql` | Guarda las cuentas de usuario, sus contraseñas protegidas y sus preferencias guardadas. | Restricciones de unicidad y registros. |
| `db/migrations/0007_admin.sql` | Agrega las herramientas para que el administrador audite y corrija los datos que la inteligencia artificial extrajo mal. | Auditoría y control de cambios. |

* **Ejercicio seguro para Tomás:** Abrí `db/migrations/0005_analitica.sql` y leé los nombres de las columnas que forman los rankings. No modifiques nada todavía, solo identificalas. Luego ejecutá en tu terminal:
  ```bash
  npm run typecheck
  ```
  Para comprobar que todo sigue en orden.

---

### b) Datos compartidos y validación (`packages/shared`)
* **Qué hace esta capa:** Es el diccionario y manual de reglas oficial del proyecto. Como la web, la app móvil y el servidor hablan entre sí, este paquete define exactamente qué forma tiene una oferta o un usuario para que nadie se equivoque.
* **Concepto clave:** *Esquema Zod* (un patovica o guardia de seguridad digital que revisa que los datos que llegan tengan exactamente la forma esperada antes de dejarlos pasar).

| Archivo | Qué hace | Concepto que usa |
| :--- | :--- | :--- |
| `packages/shared/src/index.ts` | El punto central de exportación: junta todo lo que este paquete comparte con el resto del sistema. | Módulos y exportaciones (`export`). |
| `packages/shared/src/job.ts` | Define cómo es una oferta de trabajo (su título, su sueldo, su modalidad, su fuente). | Tipado de datos y esquemas Zod. |
| `packages/shared/src/classification.ts` | Define el contrato exacto que el clasificador de IA debe responderle a la API. | Estructuras de datos estrictas. |
| `packages/shared/src/analytics.ts` | Guarda los umbrales numéricos de las reglas de negocio (ej. qué porcentaje define una coincidencia). | Constantes configurables. |
| `packages/shared/src/user.ts` | Define las reglas para registrarse, iniciar sesión y guardar preferencias de usuario. | Validación de credenciales. |

* **Ejercicio seguro para Tomás:** Abrí `packages/shared/src/analytics.ts` y buscá la sección de umbrales (`THRESHOLDS`). Cambiá temporalmente un número de porcentaje de coincidencia. Ejecutá en tu terminal:
  ```bash
  npm test
  ```
  para ver cómo los tests unitarios detectan el cambio o validan las reglas. Luego dejalo como estaba.

---

### c) API en Node (`apps/api`)
* **Qué hace esta capa:** Es el mozo o recepcionista del sistema. Recibe los pedidos que hacen la web y el celular, va a buscar los datos a la base de datos, le pide ayuda al clasificador de IA cuando hace falta, y devuelve la respuesta ordenada.
* **Concepto clave:** *Endpoint* (una ventanilla o puerta de atención específica en el servidor, por ejemplo `/api/jobs` para pedir ofertas).

| Archivo | Qué hace | Concepto que usa |
| :--- | :--- | :--- |
| `apps/api/src/app.ts` | Arma el servidor principal (Fastify) y enchufa todos los módulos y reglas de seguridad. | Inyección de dependencias. |
| `apps/api/src/db/pool.ts` | Administra la conexión a PostgreSQL reutilizando los canales abiertos para no saturar el sistema. | Pool de conexiones (como una central telefónica con varias líneas). |
| `apps/api/src/modules/ingestion/repository.ts` | Se encarga exclusivamente de guardar y leer las ofertas traídas de internet en la base de datos. | Consultas SQL parametrizadas (seguras contra ataques). |
| `apps/api/src/modules/catalog/repository.ts` | Consulta y resuelve el catálogo oficial de competencias tecnológicas. | Búsquedas eficientes. |
| `apps/api/src/modules/classification/client.ts` | Es el cliente HTTP que llama por debajo al servicio en Python para clasificar las ofertas con IA. | Comunicación entre servicios (HTTP fetch). |
| `apps/api/src/modules/identity/routes.ts` | Maneja las rutas de registro, inicio de sesión y verificación de tokens de seguridad. | Autenticación y cookies/tokens. |

* **Ejercicio seguro para Tomás:** Abrí `apps/api/src/app.ts` y observá cómo se configuran las rutas básicas. Ejecutá en tu terminal:
  ```bash
  npm run typecheck
  ```
  para verificar que los tipos de TypeScript de la API están impecables.

---

### d) Clasificador en Python (`services/classifier`)
* **Qué hace esta capa:** Es el especialista en inteligencia artificial del equipo. Lee el texto crudo de una oferta de trabajo que trajo el importador y extrae limpiamente qué tecnologías pide (ej. React, Docker) y si son obligatorias o deseadas.
* **Concepto clave:** *FastAPI y Pydantic* (herramientas de Python para armar un servidor web rápido y validar que la IA responda exactamente en formato JSON válido).

| Archivo | Qué hace | Concepto que usa |
| :--- | :--- | :--- |
| `services/classifier/app/main.py` | Recibe las peticiones HTTP con el texto de la oferta y coordina la clasificación. | Servidor web con FastAPI. |
| `services/classifier/app/models.py` | Define las estructuras de datos que Python espera recibir y devolver. | Modelos de validación (Pydantic). |
| `services/classifier/app/providers.py` | Conecta con Ollama (en tu computadora) o con Gemini (de respaldo) para hacer la magia de la IA. | Patrón proveedor / interfaz común. |
| `services/classifier/tests/test_classifier.py` | Pruebas automáticas que aseguran que el clasificador responde correctamente ante textos de prueba. | Tests unitarios con `pytest`. |

* **Ejercicio seguro para Tomás:** Abrí `services/classifier/tests/test_classifier.py` para ver cómo se comprueba que la IA funciona bien con datos simulados. (Para correr los tests de Python, podés usar pytest dentro de la carpeta del servicio).

---

### e) Web con React y Next.js (`apps/web`)
* **Qué hace esta capa:** Es la cara visible del proyecto en la computadora. La página web moderna donde cualquier persona puede entrar a ver el ranking de tecnologías, el feed de ofertas y su perfil personalizado.
* **Concepto clave:** *Componente de React* (una pieza de interfaz reutilizable, como un bloque de Lego: un botón, una tarjeta de oferta, una barra de navegación).

| Archivo | Qué hace | Concepto que usa |
| :--- | :--- | :--- |
| `apps/web/src/app/page.tsx` | La página de portada principal (el Perfil comodín). | Renderizado en servidor (SSR). |
| `apps/web/src/app/ranking/page.tsx` | Muestra el ranking público de demanda tecnológica por perfil y país. | Tablas y visualización de datos. |
| `apps/web/src/components/Feed.tsx` | Muestra la lista interactiva de ofertas de trabajo con opción de ver más. | Listas dinámicas y estado en React. |
| `apps/web/src/components/FilterForm.tsx` | El formulario con filtros (por seniority, modalidad, etc.) para afinar la búsqueda. | Formularios y manejo de eventos. |
| `apps/web/src/lib/client.ts` | El puente que hace las peticiones HTTP desde el navegador hacia la API. | Cliente HTTP centralizado. |

* **Ejercicio seguro para Tomás:** Abrí `apps/web/src/components/FilterForm.tsx` y leé los textos de las etiquetas que ve el usuario en pantalla. Luego ejecutá:
  ```bash
  npm run typecheck
  ```
  en la raíz para verificar que la web compila sin errores.

---

### f) App móvil con React Native y Expo (`apps/mobile`)
* **Qué hace esta capa:** Es la versión de bolsillo del proyecto. Permite llevar el radar de demanda tecnológica en el celular con notificaciones y funcionamiento preparado para cuando hay poca señal.
* **Concepto clave:** *Modo offline* (la capacidad de guardar una copia de los datos en el teléfono para poder seguir viendo información aunque el celular no tenga internet en ese momento).

| Archivo | Qué hace | Concepto que usa |
| :--- | :--- | :--- |
| `apps/mobile/src/app/index.tsx` | La pantalla de inicio de la aplicación móvil (perfil y avance). | Pantallas móviles nativas. |
| `apps/mobile/src/app/ofertas.tsx` | El feed adaptado para pantallas táctiles de celulares. | Listas desplazables (`FlatList`). |
| `apps/mobile/src/components/ConnectionBanner.tsx` | Una barra superior que avisa si el celular está conectado a internet o si hay cambios pendientes de sincronizar. | Indicador de estado de red. |
| `apps/mobile/src/lib/api.ts` | El cliente que se conecta a la API desde el dispositivo móvil usando tokens de seguridad. | Cabeceras de autorización HTTP. |
| `apps/mobile/src/lib/offline.ts` | Guarda y recupera datos del almacenamiento local del teléfono y encola acciones sin red. | Caché local y cola de sincronización. |

* **Ejercicio seguro para Tomás:** Abrí `apps/mobile/src/components/ConnectionBanner.tsx` para ver cómo la app detecta si hay conexión a internet. Luego ejecutá:
  ```bash
  npm run typecheck
  ```
  para comprobar que todo está correcto.

---

## 3. Qué estudiar y qué leer

Para dominar cada tecnología de tu proyecto, te recomendamos leer estos recursos oficiales en este orden exacto:

| Tema | Dónde está en tu proyecto | Qué leer y orden sugerido |
| :--- | :--- | :--- |
| **JavaScript** | En toda la lógica de la API, web y app. | **MDN en español:** [Guía de Scripting](https://developer.mozilla.org/es/docs/Learn_web_development/Core/Scripting)<br>1. Variables y funciones<br>2. Arrays y objetos<br>3. `async/await` (para operaciones asíncronas) |
| **TypeScript** | En `packages/shared`, `apps/api`, `apps/web`, `apps/mobile`. | **TypeScript Handbook oficial:** [Introduction](https://www.typescriptlang.org/docs/handbook/intro.html)<br>1. Tipos básicos<br>2. Interfaces<br>3. Genéricos |
| **React** | En `apps/web` y `apps/mobile`. | **React Docs oficial:** [Tutorial de React](https://es.react.dev/learn)<br>1. Componentes<br>2. Estado (`useState`)<br>3. Efectos (`useEffect`) |
| **Next.js** | En `apps/web`. | **Next.js Learn oficial:** [Next.js Course](https://nextjs.org/learn)<br>1. Rutas básicas<br>2. Componentes de servidor (*Server Components*) |
| **Python** | En `services/classifier`. | **Tutorial oficial de Python (en español):** [Tutorial](https://docs.python.org/es/3/tutorial/)<br>1. Primeros pasos<br>2. Control de flujo<br>3. Funciones |
| **SQL** | En `db/migrations`. | **SQLBolt:** [Interactive SQL Tutorial](https://sqlbolt.com/)<br>1. `SELECT` (consultas básicas)<br>2. `JOIN` (conectar tablas)<br>3. `GROUP BY` (agrupar y resumir) |

---

## 4. Glosario (Términos explicados fácil)

1. **API:** Un mozo digital que recibe pedidos de una aplicación y va a buscar la respuesta al servidor.
2. **Endpoint:** Una dirección o ventanilla específica dentro de la API (ej. `/api/jobs`) para pedir un dato determinado.
3. **Migración:** Un archivo de instrucciones ordenadas con números que modifica o actualiza la estructura de la base de datos.
4. **Esquema:** Un contrato o regla estricta que define qué forma, tipo y campos obligatorios debe tener un dato.
5. **Token:** Una credencial digital cifrada (como una llave temporal) que demuestra que un usuario ya inició sesión y está autorizado.
6. **Caché:** Una copia temporal de los datos guardada más cerca del usuario para que carguen de forma instantánea sin ir al servidor principal.
7. **Transacción:** Un grupo de operaciones en la base de datos que o se hacen todas juntas con éxito o no se hace ninguna (si falla algo, se deshace).
8. **Componente:** Una pieza visual y funcional reutilizable de interfaz (como un ladrillo de construcción en React).
9. **Estado:** La memoria interna de una pantalla o componente que cambia cuando el usuario interactúa (ej. si un botón está cargando o listo).
10. **Hook:** Una función especial de React (como `useState`) que permite "enganchar" características avanzadas a los componentes.
11. **Vista materializada:** Una tabla especial en la base de datos que guarda precalculados los resultados de consultas pesadas para que respondan al instante.
12. **Monorepo:** Un único repositorio de código que contiene varios proyectos independientes (`shared`, `api`, `web`, `mobile`) compartiendo recursos.
13. **Zod:** Una biblioteca de TypeScript para validar que los datos cumplan exactamente con un esquema definido.
14. **Docker:** Una tecnología que encierra programas (como PostgreSQL) dentro de "cajas" virtuales aisladas para que funcionen igual en cualquier computadora.
15. **Asíncrono:** Una tarea que se lanza a procesar en segundo plano mientras el programa sigue atendiendo otras cosas sin quedarse tildado esperando.
16. **Seniority:** El nivel de experiencia requerido para un puesto de trabajo (junior, semi-senior, senior).
17. **Workspace:** Un espacio de trabajo dentro del monorepo que permite interconectar paquetes locales fácilmente mediante npm.
