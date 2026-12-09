# Publicar la app móvil (APK) gratis con EAS Build

Guía paso a paso para generar un **APK** de `apps/mobile` y instalarlo en un celular Android sin pasar por Google Play.
Condiciones verificadas el 2026-12-08 en [docs.expo.dev](https://docs.expo.dev/build/setup/); **cambian con el tiempo**.

## Conceptos

- **EAS Build**: servicio de Expo que compila la app en sus servidores (no hace falta Android Studio). Es gratis con una cuenta de Expo.
- **APK**: instalador de Android que se puede instalar directo. El formato por defecto (`.aab`) es solo para Google Play.
- **Perfil de build** (`preview`): configuración con nombre dentro de `apps/mobile/eas.json`. El nuestro usa
  `distribution: internal` (genera un enlace de descarga) y `buildType: apk`.
- **`EXPO_PUBLIC_*`**: las variables con este prefijo se **incrustan en el código de la app al compilar**. Cualquiera
  que abra el APK las puede leer: sirven para una URL pública, **nunca para secretos**.

## Requisitos

1. **API pública con HTTPS** desplegada según `docs/despliegue-gratis.md` (Render), p. ej. `https://radar-api-XXXX.onrender.com`.
   Probá `https://radar-api-XXXX.onrender.com/health` en el navegador antes de seguir.
2. Cuenta gratuita en [expo.dev/signup](https://expo.dev/signup).
3. Node instalado (el del proyecto) y un celular Android.

## Paso 1. Instalar eas-cli e iniciar sesión

```powershell
npm install --global eas-cli
eas login
eas whoami        # confirma con qué cuenta estás
```

(Alternativa sin instalar: `npx eas-cli@latest`, usándolo en lugar de `eas` en cada comando.)

## Paso 2. Vincular el proyecto

Desde la carpeta de la app:

```powershell
cd apps/mobile
eas init          # crea el proyecto en tu cuenta de Expo y escribe su id en app.json
```

`eas.json` ya existe en el repo; no hace falta correr `eas build:configure`.

## Paso 3. Cargar la URL de la API (sin escribirla en el repo)

Las **variables de entorno de EAS** viven en tu cuenta de Expo, no en Git. El perfil `preview` ya declara
`"environment": "preview"`, así que lee las variables de ese entorno.

```powershell
eas env:create --name EXPO_PUBLIC_API_URL --value "https://radar-api-XXXX.onrender.com" --environment preview --visibility plaintext
eas env:list --environment preview     # verificá que quedó cargada
```

Notas:
- `plaintext` porque es una URL pública y, al empezar con `EXPO_PUBLIC_`, igual queda visible dentro del APK.
- La documentación oficial de Expo muestra el mismo alta con `eas env:set`; si `env:create` no existe en tu versión,
  corré `eas env:create --help` y usá el comando que te indique. Para cambiar un valor existente, usá `--force`
  (ver `--help`).
- Sin la variable, la app cae a la dirección de desarrollo (`10.0.2.2`) y **no va a conectar** desde un celular real.

## Paso 4. Generar el APK

```powershell
eas build -p android --profile preview
```

- La primera vez pregunta si generar una **keystore** (la firma de la app): aceptá, EAS la guarda por vos.
- El build corre en la nube; el comando muestra el progreso y un enlace al detalle en expo.dev.
- Al terminar te da la URL del APK.

## Paso 5. Instalar en el celular

1. Abrí el enlace del build en el navegador del celular (mandátelo por mail o chat) y descargá el `.apk`.
2. Android avisa que la app no viene de Play Store: permití "instalar apps desconocidas" para ese navegador y confirmá.
3. Alternativa por cable: activá la depuración USB y corré `adb install ruta/al/archivo.apk`.

## Distribución por enlace

Cada build `internal` tiene su propia URL (con un UUID de 32 caracteres) que **abre cualquiera que la tenga**. Compartila
con quien quieras que pruebe la app (por ejemplo, en el portfolio o a un reclutador). Para exigir login con una cuenta de
Expo autorizada, desactivá **Unauthenticated access to internal builds** en la configuración del proyecto en expo.dev.

## Actualizar la app

Cada cambio de código (o de la URL de la API) requiere una **build nueva**: repetí el Paso 4 y compartí el enlace nuevo.
Quien ya la tiene instalada puede instalar la nueva encima, siempre que la firma sea la misma (por eso conviene no
perder la keystore: EAS la conserva en tu cuenta). `eas.json` usa `appVersionSource: local`, o sea que la versión sale de
`app.json`; subí `android.versionCode` en cada build para que Android acepte la actualización.

## Límites del plan gratis

- Hoy el plan Free de Expo ([expo.dev/pricing](https://expo.dev/pricing)) indica hasta **15 builds de Android y 15 de iOS por mes**.
  Contalos: un error de configuración también gasta una build. No encontré en la página si pide tarjeta; revisalo al crear la cuenta.
- Usa la **cola de baja prioridad**: en horas pico la espera puede superar 90 minutos.

## Errores comunes

| Síntoma | Causa y solución |
| --- | --- |
| El build queda "In queue" mucho rato | Cola gratuita. Esperá o probá en horario de poca demanda; no lo canceles y relances (gastarías otra build). |
| "Build limit reached" / no deja lanzar | Se agotó el cupo mensual gratis. Esperá al mes siguiente o instalá una versión ya generada. |
| La app abre pero no carga datos | Falta o está mal `EXPO_PUBLIC_API_URL` en el entorno `preview` (se lee **al compilar**: corregila y hacé otra build). |
| Error de red con una URL `http://` | Android bloquea tráfico sin cifrar (**cleartext**) en builds de release. `app.json` hoy tiene `usesCleartextTraffic: true` para desarrollo; en producción usá siempre `https://` y evaluá desactivarlo. |
| Primera pantalla tarda ~1 minuto o falla por timeout | La API gratis de Render **se duerme a los 15 min**. Abrí `/health` antes de mostrar la app y reintentá; la app debería mostrar "despertando el servidor…". |
| "App no instalada" al actualizar | La firma o el `versionCode` no coinciden. Desinstalá la versión vieja o subí `versionCode`. |
| `eas: command not found` | Reabrí la terminal tras instalar globalmente, o usá `npx eas-cli@latest`. |

## Referencias

- [Configurar EAS Build](https://docs.expo.dev/build/setup/) · [APK para dispositivo](https://docs.expo.dev/build-reference/apk/)
- [Distribución interna](https://docs.expo.dev/build/internal-distribution/) · [Variables de entorno en EAS](https://docs.expo.dev/eas/environment-variables/manage/)
