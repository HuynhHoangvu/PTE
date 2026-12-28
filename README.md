# PTE Study

A practice platform for the PTE Academic exam. It covers all 22 question types, scores answers automatically, and runs on web, Android and iOS from one codebase.

**Live demo:** https://pte-study.up.railway.app

## Features

- 22 question types: 7 Speaking, 2 Writing, 5 Reading, 8 Listening
- Scoring based on the published Pearson rubric, with feedback ([how it works](docs/scoring.md))
- Mock tests built from the real test structure, practice history and progress tracking
- 10 free AI scorings per learner, then credit packs paid by bank transfer
- Email and Google sign-in with role-based access
- Staff area: question editor, mock test builder, score review, users, orders and audit log
- Vietnamese and English interface

> Scores are practice estimates, not official Pearson results.

## Architecture

```
React app  →  NestJS API  →  PostgreSQL
                  │
                  ├─→  Python scorer (Whisper transcript, pronunciation, fluency)
                  └─→  Gemini API (content and language marks)
```

| Part | Stack |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Zustand, TanStack Query, Capacitor |
| Backend | NestJS, TypeORM, PostgreSQL, Passport (JWT, Google), Swagger |
| Scorer | Python, FastAPI, faster-whisper, Pronunciada |
| Delivery | GitHub Actions, Docker Compose, Railway, Codemagic |

## Getting started

You need Node.js 24, Docker and a Gemini API key.

**1. Start the database and scorer**

```bash
export GEMINI_API_KEY=your_key
docker compose up -d postgres python-scorer
```

**2. Start the API**

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

In `.env`, set `DB_PORT=5433`, `DB_PASSWORD=123456`, `GEMINI_API_KEY`, and `ADMIN_EMAIL` with `ADMIN_PASSWORD` for the first admin. Database tables are created on first start.

**3. Start the web app** in a second terminal

```bash
cd frontend
npm install
npm run dev
```

| Service | URL |
|---|---|
| Web app | http://localhost:5173 |
| API | http://localhost:3000 |
| API docs | http://localhost:3000/api/docs |
| Scorer | http://localhost:8001 |

## Tests

```bash
cd backend && DB_HOST=127.0.0.1 DB_PORT=5433 DB_PASSWORD=123456 npm test
cd frontend && npm test
python -m unittest discover -s python-scorer/tests
```

Run each line from the project root. The scorer tests need `numpy`.

## Deploying

Set `NODE_ENV=production`, `DATABASE_URL`, a private `JWT_SECRET`, `GEMINI_API_KEY`, `PYTHON_SCORER_URL` and `FRONTEND_URL`. Set `BANK_NAME`, `BANK_ACCOUNT` and `BANK_HOLDER` to sell credits. Migrations run when the API starts, so back up the database first.

## Project structure

```
backend/         REST API
frontend/        Web and mobile app
python-scorer/   Speech recognition and scoring
docs/            Scoring rules and design notes
```

To publish the Android app, see [PLAYSTORE_RELEASE.md](frontend/PLAYSTORE_RELEASE.md).
