# Radar de demanda tech

[Versión en español](README.md)

Web platform and mobile app that analyzes job offers and freelance projects with AI to measure what technologies, soft skills, certifications, and evidence the market is asking for. Its center is the Wildcard Profile: the minimum requested by more than half of job offers in the last 90 days.

## What it does

- Wildcard Profile by profile and country
- Technology ranking with average monthly salary in USD
- User account with their skills, progress percentage, and plan for what to learn first (free first)
- Job offer feed: first 100% compatible, then 60 to 99% with "you're missing"
- Admin panel to approve, merge, or discard skills, correct classifications, with auditing
- Mobile app that works offline and alerts compatible job offers at 100%
- Wildcard profile per seniority level (Junior / Mid / Senior): what listings ask for vs. what is realistically expected
- Recommended certifications **deduced** from the most requested technologies (listings rarely name certifications)
- Education requested by listings and winning combinations, keeping measured data apart from interpretation
- Only IT listings count toward percentages

![Wildcard profile](docs/img/perfil-comodin.png)

## Data sources

- Daily automatic import from Get on Board, Himalayas, Remotive (up to 4 queries per day) and Hacker News "Who is hiring", all with public API
- Each offer is displayed with its source and original link
- LinkedIn, Workana, Freelancer.com, and Computrabajo are not used as they prohibit it
- ExchangeRate-API quotes

## Architecture

| Layer | Technology |
| --- | --- |
| Web | Next.js 16 + React 19 + Tailwind |
| Mobile | React Native + Expo SDK 58 |
| API | Node.js 24 + TypeScript 7 + Fastify |
| Classification | Python + FastAPI |
| AI | Local Ollama (qwen2.5-coder:7b), with Gemini as an alternative behind a common interface |
| Database | PostgreSQL 17 in Docker |
| Validation | Shared Zod schemas (and Pydantic in Python) |
| Tests and CI | Vitest, pytest, and GitHub Actions |

For more details and decisions, see [docs/arquitectura.md](docs/arquitectura.md) (in Spanish).

## How to run it

Requirements: Node.js 24, Docker Desktop, Python 3.13, and Ollama with the qwen2.5-coder:7b model.

1. `cp .env.example .env` and complete `JWT_SECRET` (command: `node -e "console.log(require('crypto').randomBytes(48).toString('base64url'))"`)
2. `npm install`
3. `docker compose up -d`
4. `npm run db:migrate`
5. Classifier: `cd services/classifier && python -m venv .venv && .venv/Scripts/pip install -r requirements.txt` (in Windows) and then `npm run classifier:dev`
6. `npm run import` (pulls job offers) and `npm run classify` (classifies them with AI)
7. `npm run dev -w @radar/api` (API on port 3000) and `npm run dev -w @radar/web` (web on http://localhost:3001)
8. Mobile app: copy `apps/mobile/.env.example` to `apps/mobile/.env` and `npx expo start` inside `apps/mobile`
9. Admin: `npm run make-admin -- tu@email`

## Quality

- Strict TypeScript without any
- All inputs validated with shared schemas
- Tests and CI on every push
- The interfaces follow the 10 Nielsen heuristics, especially visibility of state (skeletons, stateful buttons, mobile connection status)
- Learning log in [docs/bitacora.md](docs/bitacora.md) (in Spanish)

## Commands

```bash
npm run typecheck
npm test
npm run build
```

## License

MIT, see [LICENSE](LICENSE).

## Author

Tomás Gervasoni.

