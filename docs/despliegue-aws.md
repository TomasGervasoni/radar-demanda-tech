# Despliegue: orientado a AWS

## Por qué AWS (decisión basada en datos)

El objetivo es alinear el perfil con lo que **más pide el mercado**. En las ofertas vigentes de los últimos
90 días (543 ofertas de IT, medido el 2026-12-08):

| Nube | Ofertas que la piden | % |
| --- | --- | --- |
| **AWS** | 142 | 26% |
| Azure | 79 | 15% |
| Google Cloud | 75 | 14% |

AWS se pide casi el doble que Google Cloud. La cifra se puede volver a medir en el panel de la web
(Perfil comodín) o en `/admin/datos`. Por eso el despliegue futuro y las certificaciones recomendadas se
orientan a **AWS** (p. ej. AWS Cloud Practitioner). Esto reemplaza a Google Cloud Run como destino previsto.

## Qué se despliega

| Pieza | Opción en AWS (a evaluar) |
| --- | --- |
| API (Node) y web (Next.js) | contenedores Docker en ECS Fargate o App Runner, o AWS Lambda para la API |
| Clasificador (Python) | contenedor; en la nube usa **Gemini** (no hay GPU local) |
| Base de datos | Amazon RDS for PostgreSQL |
| Tarea diaria de importación | Amazon EventBridge Scheduler + tarea/Lambda |

## Restricción "todo gratis"

AWS tiene capa gratuita y créditos para cuentas nuevas, pero **sus condiciones cambian y algunos servicios
(RDS, Fargate, App Runner) no son gratis de forma permanente**. Antes de crear la cuenta hay que revisar el
plan gratuito vigente y poner alertas de presupuesto en 0 USD. Si no alcanza, la API puede quedarse
corriendo local y desplegarse solo la web.

Mientras no haya tarjeta, el despliegue gratis es el de `docs/despliegue-gratis.md` (Vercel + Render + Neon).

## Plan gratuito de AWS para cuentas nuevas (verificado 2026-12-08)

Según la [documentación de AWS](https://docs.aws.amazon.com/awsaccountbilling/latest/aboutv2/free-tier-plans.html):
las cuentas nuevas reciben US$100 de crédito (más hasta US$100 por completar actividades). El **plan gratuito no genera cargos**
y no incluye servicios que puedan gastar los créditos, **pero termina a los 6 meses o al agotarse el crédito, y entonces la cuenta se cierra
automáticamente** (se conservan los datos 90 días). O sea: sirve para aprender y practicar con $0, **no como hosting permanente**.
