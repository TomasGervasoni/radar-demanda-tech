# Despliegue 100% gratis y sin tarjeta

Guía paso a paso. Condiciones verificadas el 2026-12-08 en la documentación de cada servicio; **cambian con el
tiempo**, así que revisá el enlace antes de crear cada cuenta.

## Qué va dónde

| Pieza | Servicio | Gratis y sin tarjeta | Límites que importan |
| --- | --- | --- | --- |
| Web (Next.js) | [Vercel Hobby](https://vercel.com/docs/plans/hobby) | Sí | Uso personal/no comercial; si pasás los límites, pausa 30 días |
| Base de datos | [Neon Free](https://neon.com/pricing) | Sí, sin tarjeta | 1 GB por proyecto (hoy usamos 21 MB); se "duerme" a los 5 min (despierta en milisegundos) |
| API (Node) | [Render Free](https://render.com/docs/free) | Sin tarjeta según Render (hay reportes aislados que la piden) | **Se duerme a los 15 min sin visitas y tarda ~1 min en despertar**; 750 h/mes |
| Clasificador (Ollama) | Tu PC | Sí | Corre local y escribe en la base de la nube |
| App móvil | Expo Go | Sí | Apunta a la URL HTTPS de la API |

No usar la base gratis de Render: **vence a los 30 días**. Por eso la base va en Neon.

## Cómo funciona

```
Celular / navegador → Vercel (web) → /api/* → Render (API) → Neon (PostgreSQL)
                                                              ↑
                       Tu PC: importador + clasificador (Ollama) escriben a Neon
```

## Lo que ya está preparado en el repo

- `render.yaml`: plantilla de la API en Render (plan free, comando de arranque, chequeo `/health`).
- `npm run start:prod -w @radar/api` y `db:migrate:prod`: arrancan sin archivo `.env` (en la nube las variables las pone el panel).
- La API toma el puerto de `PORT` (lo define Render) y confía en el proxy para ver la IP real.

## Pasos (los hacés vos, uno por vez)

### Paso 1. Base de datos en Neon
1. Entrá a neon.com, "Sign up" con tu cuenta de GitHub (no pide tarjeta).
2. Creá un proyecto (nombre: `radar`, región: la más cercana a vos, p. ej. São Paulo o US East).
3. Copiá la **connection string** (empieza con `postgresql://...` y termina con `?sslmode=require`). **No la pegues en el chat**: es una contraseña.
4. Cargá los datos desde tu PC, con la string en una variable (Docker Desktop encendido):
   ```powershell
   $env:NEON_URL = "postgresql://...pegá la tuya acá..."
   docker exec radar-db pg_dump -U radar -d radar --no-owner --no-privileges | docker exec -i radar-db psql $env:NEON_URL
   ```
   (Esto copia las 14 migraciones, las ofertas, las competencias y las vistas.)

### Paso 2. API en Render
1. Entrá a render.com, "Get Started" con GitHub. Si en algún momento pide tarjeta, pará y avisame.
2. "New" → "Blueprint" → elegí este repo (Render puede leer repos privados si le das permiso) → se lee `render.yaml`.
3. Te pide `DATABASE_URL` (la de Neon) y `JWT_SECRET`. Para el secreto, generalo en tu PC y pegalo solo en Render:
   ```powershell
   node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"
   ```
4. Esperá el deploy. Probá `https://radar-api-XXXX.onrender.com/health` (la primera vez puede tardar ~1 minuto).

### Paso 3. Web en Vercel
1. Entrá a vercel.com, "Sign up" con GitHub (plan Hobby).
2. "Add New → Project" → elegí el repo → **Root Directory: `apps/web`**.
3. Variable de entorno `API_URL` = la URL de Render (sin `/` al final).
4. Deploy. La web queda en `https://tu-proyecto.vercel.app`.

### Paso 4. App móvil
En `apps/mobile/.env`: `EXPO_PUBLIC_API_URL=https://radar-api-XXXX.onrender.com`. Reiniciá Metro. Con HTTPS no hace falta `adb reverse`.

### Paso 5. Importación y clasificación diarias
En tu `.env` local cambiá `DATABASE_URL` por la de Neon: la tarea de las 6:00 importa y clasifica con Ollama escribiendo directo en la nube.

## Limitaciones honestas

- **La API se duerme**: la primera visita después de 15 minutos tarda ~1 minuto. Para un portfolio se avisa en la web ("despertando el servidor…").
- La web precalcula páginas con datos de la API al construir: la API tiene que estar despierta durante el build en Vercel (abrí `/health` antes de desplegar).
- Vercel Hobby es para uso **no comercial**: sirve para el portfolio; si más adelante cobrás servicios con la app, hay que revisar sus términos.
- Si superás los límites (Neon 100 h de cómputo/mes, Render 750 h), el servicio se suspende hasta el mes siguiente: no cobran sin tarjeta.
- El repo puede seguir **privado**: Vercel y Render se conectan con permiso a repos privados.
- AWS queda para cuando haya tarjeta (ver `docs/despliegue-aws.md`).

## Actualización diaria en GitHub (sin tu PC)

`.github/workflows/sync-diario.yml` corre todos los días a las 06:00 (Argentina) en GitHub Actions: aplica migraciones, importa
las 4 fuentes, cierra las ofertas que ya no existen, reentrena el modelo de ML y clasifica lo nuevo **sin LLM ni GPU**
(catálogo por texto + modelo propio). Es menos fino que Ollama (marca como "reglas" en `ai_provider`), pero no depende de nada tuyo.
Usa unos 5 minutos por día de los ~2.000 minutos mensuales gratis de GitHub para repos privados (sin tarjeta, se bloquea al agotarse, no cobra).
Secreto necesario: `DATABASE_URL` (Settings → Secrets and variables → Actions → New repository secret).

## Revisión de seguridad (2026-12-08)

- **Secretos:** ninguno en el repo (`.env` ignorado; solo hay credenciales locales de ejemplo). En la nube van en variables de Render/Vercel/GitHub; el navegador y la app nunca ven claves.
- **Sesión:** cookies `httpOnly`, `secure` en producción, `sameSite=lax`; JWT con secreto de al menos 32 caracteres (la API no arranca sin él); roles verificados en el servidor.
- **CORS:** sin CORS abierto; el navegador habla con un solo origen (Vercel reenvía `/api/*`).
- **Tope de pedidos:** 300 por minuto por IP en general y 20 por minuto en login/registro/refresh. Detrás del proxy se toma la IP real.
- **Errores:** los errores internos devuelven un mensaje genérico (el detalle queda en el log del servidor).
- **Cabeceras de la web:** `nosniff`, `X-Frame-Options: DENY`, `Referrer-Policy`, `Permissions-Policy`. HTTPS lo fuerzan Vercel y Render.
- **Pendiente a conciencia:** la IP se toma de `X-Forwarded-For`, que alguien podría falsear para esquivar el tope; para un portfolio es aceptable.
- **Tu PC:** no se expone. Solo hace conexiones de salida (si algún día usás Ollama a mano).
