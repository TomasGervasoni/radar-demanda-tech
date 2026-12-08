# CI/CD: qué hay de verdad en este proyecto

Para el CV y las entrevistas conviene decir **exactamente** lo que existe.

## Integración continua (CI) — SÍ existe

- **GitHub Actions** (`.github/workflows/ci.yml`) corre en **cada push a `main` y en cada pull request**:
  `npm ci`, `npm run typecheck`, `npm test` (TypeScript: shared, api, web, mobile) y los tests de Python
  del clasificador (`pytest`, incluido el modelo de ML).
- Si algo falla, GitHub marca el commit en rojo. Nada se considera terminado sin CI en verde
  (ver `docs/estandares-de-calidad.md`).

**Frase para el CV:** "CI con GitHub Actions: typecheck y tests automáticos (Vitest y pytest) en cada push."

## Pruebas en dispositivo real — existen, pero son manuales

- La app móvil se prueba en un **celular Android real por USB** con `adb` y Expo Go (`npm run movil`
  aplica `adb reverse`, así el celular ve la API de la PC sin depender del wifi).
- Eso es **prueba manual en dispositivo**, no pruebas automatizadas: el celular lo mira una persona.
  Los tests automáticos son los de Vitest/pytest que corre la CI.

## Entrega continua / despliegue (CD) — todavía NO existe

- Subir cambios a GitHub **no despliega** nada: la app todavía no está publicada en un servidor.
- Por lo tanto **no se puede decir "CD"** hasta que haya un entorno desplegado automáticamente.
- Lo que sí hay es `.github/workflows/release.yml`: al crear una etiqueta `vX.Y.Z` corre las verificaciones y
  publica un **Release** en GitHub con el código de esa versión. Es entrega de versiones, **no despliegue**.

## Plan para tener CD de verdad (cuando se publique en AWS)

1. Un workflow `deploy.yml` que, después de que CI pase en `main`, construya las imágenes Docker de API,
   web y clasificador, las suba a Amazon ECR y actualice el servicio.
2. Autenticación de GitHub hacia AWS con **OIDC** (sin guardar claves de acceso en el repo).
3. Migraciones de base de datos como paso previo al despliegue, con una verificación de salud (`/health`)
   antes de dar el despliegue por bueno.

Recién entonces se puede escribir "CI/CD con GitHub Actions y AWS".
