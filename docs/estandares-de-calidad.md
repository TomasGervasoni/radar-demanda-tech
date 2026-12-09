# Estándares de calidad

Una etapa está **terminada** solo cuando cumple todo lo de esta página **y
el autor la aprueba**. Si algo no se cumple, la etapa sigue abierta.

## 1. Definición de terminado (todas las etapas)

- `npm run typecheck` pasa sin errores en todos los workspaces.
- `npm test` pasa, y la lógica nueva tiene tests (los criterios de aceptación
  de las historias de usuario se escriben como tests).
- El CI de GitHub Actions está en verde.
- Ninguna entrada externa (usuarios, APIs, IA) llega a la base sin pasar por un
  esquema de validación.
- No hay secretos en el repositorio: todo va en variables de entorno y `.env`
  está en `.gitignore`.
- Se respetan los términos de uso de cada fuente (atribución, enlace al
  original, límites de pedidos).
- Cada paso tiene su commit, con mensaje en español.
- El paso está explicado en `docs/bitacora.md`: qué se tocó, dónde y el
  concepto detrás, para poder defenderlo en una entrevista.
- **Aprobación del autor** antes de cerrar la etapa.

## 2. Código

- TypeScript estricto según `tsconfig.base.json`; sin `any`, sin castear para
  silenciar errores, sin bajar la estrictez.
- Funciones chicas, nombres claros en inglés, comentarios en español solo
  donde aportan el *por qué*.
- Cada módulo de la API tiene su carpeta y solo lee y escribe sus propias
  tablas.
- Consultas SQL siempre parametrizadas (`$1`, `$2`), nunca armadas pegando
  texto.
- Los errores se manejan: una fuente caída o una IA que no responde no rompen
  el resto del proceso, y quedan registrados.

## 3. Interfaz: las 10 heurísticas de Nielsen (web y móvil)

Son criterio **obligatorio** para toda pantalla. Antes de cerrar una etapa con
interfaz se revisa cada pantalla contra esta lista.

### 1. Visibilidad del estado del sistema (prioridad máxima)

El usuario **nunca** espera sin saber que algo está pasando.

- Toda carga de datos muestra un **skeleton** (la silueta gris del contenido
  que va a aparecer) en vez de una pantalla en blanco.
- Todo proceso que tarde más de ~1 s muestra un indicador: spinner con texto
  ("Calculando tu avance…"), o barra de **progreso** si se puede medir
  ("Clasificando ofertas: 120 de 300").
- Los botones que disparan una acción se deshabilitan y muestran estado
  mientras trabajan ("Guardando…"), para evitar doble clic.
- Al terminar, confirmación clara ("Guardado", "3 ofertas nuevas
  compatibles").
- En el móvil, el estado de conexión y de sincronización está a la vista ("Sin
  conexión: tus cambios se guardan y se suben al volver la red").
- Cada dato del panel muestra de dónde sale y cuándo se actualizó ("Fuente: Get
  on Board, Himalayas… · Última importación: hoy 06:00 · 1.240 ofertas").

### 2. Coincidencia entre el sistema y el mundo real

Lenguaje del usuario, en español: "Te falta: Docker", no "missing_skill_ids".
Montos en USD con formato local, fechas legibles.

### 3. Control y libertad del usuario

Acciones reversibles: deshacer al descartar una oferta, cancelar formularios,
volver atrás sin perder lo cargado.

### 4. Consistencia y estándares

Los mismos componentes, colores y palabras para lo mismo en web y móvil
(por ejemplo, "Compatible" siempre con el mismo color y el mismo ícono).

### 5. Prevención de errores

Autocompletado contra el catálogo en vez de texto libre (HU-07), validación
mientras se escribe, confirmación antes de acciones destructivas.

### 6. Reconocer antes que recordar

Filtros activos visibles, competencias del usuario a la vista en el feed, el
"te falta" escrito en cada oferta en vez de obligar a compararla de memoria.

### 7. Flexibilidad y eficiencia de uso

Filtros guardados, accesos directos a lo más usado, combinaciones de
especializaciones rápidas en el simulador.

### 8. Diseño estético y minimalista

Cada pantalla muestra solo lo necesario para su objetivo; el detalle se abre a
pedido.

### 9. Ayudar a reconocer, diagnosticar y recuperarse de errores

Mensajes de error en lenguaje claro, con la causa y qué hacer: "No pudimos
cargar las ofertas. Revisá tu conexión y tocá Reintentar", nunca un código
suelto. "Datos insuficientes (menos de 30 ofertas)" en vez de un porcentaje
engañoso (RN-09).

### 10. Ayuda y documentación

Explicaciones breves en contexto (un ícono "?" que explica qué es el Perfil
comodín o cómo se calcula la cobertura).

## 4. Accesibilidad y rendimiento

- Contraste suficiente (WCAG AA), navegación con teclado en la web, etiquetas
  en los íconos.
- Panel público en menos de 1 s gracias a estadísticas precalculadas (RNF-07).

## 5. Procesos en segundo plano (backend)

La visibilidad también vale para los procesos sin pantalla:

- El importador y el clasificador escriben en consola qué están haciendo
  ("Get on Board: página 3 de 12, 40 ofertas nuevas").
- Cada ejecución queda registrada (inicio, fin, nuevas, actualizadas,
  errores), para que el admin y el panel puedan mostrar el estado.
