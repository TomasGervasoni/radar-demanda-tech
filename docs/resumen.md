# Resumen del proyecto (pausa del 7 de diciembre de 2026)

## Qué se hizo, por etapa

| Etapa | Resultado |
| --- | --- |
| 1. Base | Monorepo npm, TypeScript 7 estricto, Vitest, CI en GitHub Actions, PostgreSQL en Docker con migraciones, importador de Get on Board, API `/health` y `/jobs`. |
| 2. Ingesta | Importadores de Himalayas, Remotive (máx. 4 por día) y HN; cotizaciones a USD mensual; importación diaria programada en Windows a las 6:00. 938 ofertas reales. |
| 3. Clasificación con IA | Servicio Python + FastAPI que usa Ollama (y Gemini como respaldo); catálogo de 118 competencias con alias; `npm run classify` con progreso y tiempo estimado. |
| 4. Analítica | Vistas materializadas y endpoints del Perfil comodín, ranking, tendencia y estado de datos. |
| 5. Web pública | Next.js: Perfil comodín y ranking con filtros, skeletons y fuente de los datos. |
| 6. Cuenta y recomendación | Registro e ingreso (bcrypt + JWT + refresh rotativo), competencias del usuario, avance, plan y feed por cobertura. |
| 7. Admin | Competencias pendientes, corrección de requisitos, importaciones y auditoría. |
| 8. App móvil | Expo SDK 58: perfil, avance, feed sin conexión, avisos de ofertas al 100%. Falta compilar el APK. |
| 9. Despliegue | README en español e inglés. Falta Cloud Run (pendiente de decisión). |

**Pendiente:** APK (EAS con cuenta de expo.dev o instalar JDK 17 + Android SDK), despliegue en
Cloud Run, Power BI. La clasificación de ofertas sigue corriendo en la GPU.

## Qué hace cada botón

### Web (http://localhost:3001)

**Perfil comodín (`/`) y Ranking (`/ranking`)**
- **Filtros** (perfil, país, modalidad, tipo) y **Aplicar**: cambian la URL; el servidor pide `GET /stats/wildcard-profile` o `GET /stats/ranking` y muestra "Actualizando…" mientras tanto. Las respuestas se guardan en caché unos minutos.
- **Ingresar** (arriba a la derecha): lleva a `/cuenta`.

**Cuenta (`/cuenta`)**
- Pestañas **Ingresar / Crear cuenta**: cambian el formulario.
- **Ingresar**: `POST /auth/login`. Verifica la contraseña con bcrypt, bloquea tras 5 fallos en 15 minutos y guarda dos cookies httpOnly (acceso de 15 minutos y refresh de 30 días). Lleva a `/perfil`.
- **Crear cuenta**: `POST /auth/register`. Crea el usuario (409 si el email existe) e inicia sesión.
- **Salir**: `POST /auth/logout`. Revoca la sesión y borra las cookies.

**Mi perfil (`/perfil`)**
- **Buscador del catálogo**: espera 250 ms sin teclear y llama `GET /competencies?q=`. Solo se elige lo aprobado.
- **× en una competencia**: la quita de la lista (todavía sin guardar; muestra "Cambios sin guardar").
- **Guardar cambios**: `PUT /me/competencies`. Reemplaza la lista en una transacción y después recalcula el panel con `GET /me/progress`: % de avance, plan ordenado por ofertas que desbloquea (gratis primero) y "qué aprender después".

**Mis ofertas (`/ofertas`)**
- **Título de la oferta**: abre la publicación original en la fuente.
- **Favorita / Postulé / Descartar**: `PUT /me/tracking/:id`. Tocar de nuevo lo desmarca; descartar la saca de la lista.
- **Ver más**: pide la siguiente página de `GET /me/feed` y la agrega abajo.

**Admin (`/admin`, solo rol admin; la API lo verifica en cada pedido)**
- **Competencias pendientes**:
  - **Aprobar**: `POST /admin/competencies/:id/approve` con nombre y tipo editables; queda en el catálogo y se registra en auditoría.
  - **Fusionar con…**: abre un buscador; al elegir, `POST /admin/competencies/:id/merge` mueve sus usos a la elegida, conserva el nombre como alias y la borra.
  - **Descartar**: pide confirmación; `DELETE /admin/competencies/:id` la quita de todas las ofertas.
  - Cada acción recalcula las vistas materializadas: el panel público cambia al instante.
- **Clasificaciones**: filtros por estado (`GET /admin/jobs?status=`). **Corregir** abre el editor (`GET /admin/jobs/:id/requirements`): cambiar indispensable/deseable, quitar o agregar opciones y requisitos; **Guardar corrección** hace `PUT /admin/jobs/:id/requirements` y recalcula el panel.
- **Importaciones** (`GET /admin/imports`) y **Auditoría** (`GET /admin/audit`): solo lectura.

### App móvil (Expo)

- **Barra de conexión** (siempre visible): sin red, avisa que muestra lo último guardado y cuántos cambios esperan; al volver la red los envía solos ("Sincronizando…").
- **Perfil comodín**: deslizar hacia abajo recarga `GET /stats/wildcard-profile` y, con sesión, `GET /me/progress`. Muestra primero la copia guardada con su fecha.
- **Ofertas**: deslizar recarga `GET /me/feed`. El título abre la oferta original. **Favorita / Postulé / Descartar** llaman `PUT /me/tracking/:id`; sin red se guardan en la cola del teléfono.
- **Cuenta**:
  - **Ingresar / Crear cuenta**: `POST /auth/login` o `/auth/register`; los tokens se guardan cifrados en SecureStore.
  - **Avisos (Activados / Desactivados)**: pide permiso de notificaciones y registra una tarea en segundo plano que, cada hora aproximadamente, consulta el feed y notifica cada oferta nueva compatible al 100%.
  - **Cerrar sesión**: `POST /auth/logout` y borra los tokens del teléfono.
