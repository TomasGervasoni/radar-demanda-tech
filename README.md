# Radar de demanda tech

[![CI](https://github.com/TomasGervasoni/radar-demanda-tech/actions/workflows/ci.yml/badge.svg)](https://github.com/TomasGervasoni/radar-demanda-tech/actions/workflows/ci.yml)

[English version](README.en.md)

Plataforma web y app móvil que analiza con IA ofertas de trabajo y proyectos freelance para medir qué tecnologías, habilidades blandas, certificaciones y evidencias pide el mercado. Su centro es el Perfil comodín: lo mínimo que piden más de la mitad de las ofertas de los últimos 90 días.

## Qué hace

- Perfil comodín por perfil y país
- Ranking de tecnologías con sueldo promedio en USD mensual
- Cuenta de usuario con sus competencias, % de avance y plan de qué aprender primero (gratis primero)
- Feed de ofertas: primero las compatibles al 100%, después las de 60 a 99% con "te falta"
- Panel de admin para aprobar, fusionar o descartar competencias y corregir clasificaciones, con auditoría
- App móvil que funciona sin conexión y avisa ofertas compatibles al 100%
- Perfil comodín por nivel (Junior / Semi Senior / Senior), con lo que piden las ofertas y lo que realmente se espera
- Certificaciones recomendadas **deducidas** de las tecnologías más pedidas (las ofertas casi nunca las nombran)
- Formación que piden las ofertas y combinaciones ganadoras, separando datos medidos de interpretación
- Solo cuentan ofertas de IT en los porcentajes

![Perfil comodín](docs/img/perfil-comodin.png)

### App móvil

<img src="docs/img/movil-perfil-comodin.png" alt="Perfil comodín" width="250"> <img src="docs/img/movil-ofertas.png" alt="Ofertas compatibles" width="250"> <img src="docs/img/movil-combinaciones.png" alt="Combinaciones ganadoras" width="250">

## Fuentes de datos

- Importación diaria automática desde Get on Board, Himalayas, Remotive (máximo 4 consultas por día) y Hacker News "Who is hiring", todas con API pública
- Cada oferta se muestra con su fuente y enlace original
- LinkedIn, Workana, Freelancer.com y Computrabajo no se usan porque sus términos lo prohíben
- Cotizaciones de ExchangeRate-API

## Arquitectura

| Capa | Tecnología |
| --- | --- |
| Web | Next.js 16 + React 19 + Tailwind |
| Móvil | React Native + Expo SDK 58 |
| API | Node.js 24 + TypeScript 7 + Fastify |
| Clasificación | Python + FastAPI |
| IA | Ollama local (qwen2.5-coder:7b), con Gemini como alternativa detrás de una interfaz común |
| Base de datos | PostgreSQL 17 en Docker |
| Validación | Esquemas Zod compartidos (y Pydantic en Python) |
| Tests y CI | Vitest, pytest y GitHub Actions |

Para más detalles y decisiones, ver [docs/arquitectura.md](docs/arquitectura.md).

## Cómo correrlo

Requisitos: Node.js 24, Docker Desktop, Python 3.13 y Ollama con el modelo qwen2.5-coder:7b.

1. `cp .env.example .env` y completar `JWT_SECRET` (comando: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`)
2. `npm install`
3. `docker compose up -d`
4. `npm run db:migrate`
5. Clasificador: `cd services/classifier && python -m venv .venv && .venv/Scripts/pip install -r requirements.txt` (en Windows) y luego `npm run classifier:dev`
6. `npm run import` (trae ofertas) y `npm run classify` (las clasifica con la IA)
7. `npm run dev -w @radar/api` (API en el puerto 3000) y `npm run dev -w @radar/web` (web en http://localhost:3001)
8. App móvil: copiar `apps/mobile/.env.example` a `apps/mobile/.env` y `npx expo start` dentro de `apps/mobile`
9. Admin: `npm run make-admin -- tu@email`

## Calidad

- TypeScript estricto sin any
- Toda entrada validada con esquemas compartidos
- Tests y CI en cada push
- Las interfaces siguen las 10 heurísticas de Nielsen, sobre todo la visibilidad del estado (skeletons, botones con estado, estado de conexión en el móvil)
- Desarrollo asistido por IA (Claude, Gemini CLI y Codex CLI) en tareas acotadas; cada cambio se revisa con typecheck y tests
- Bitácora de aprendizaje en [docs/bitacora.md](docs/bitacora.md)

## Comandos

```bash
npm run typecheck
npm test
npm run build
```

## Licencia

MIT, ver [LICENSE](LICENSE).

## Autor

Tomás Gervasoni · [GitHub](https://github.com/TomasGervasoni)

