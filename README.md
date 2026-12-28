# PTE Study

A practice platform for the PTE Academic exam. It covers all 22 question types, scores answers automatically, and runs on web, Android and iOS from one codebase.

**Live demo:** https://pte-study.up.railway.app

## Features

- 22 question types: 7 Speaking, 2 Writing, 5 Reading, 8 Listening
- Automatic scoring with feedback for Speaking and Writing
- Full mock tests, practice history and progress tracking
- Email and Google sign-in with role-based access
- Admin tools for questions, mock tests and users
- Vietnamese and English interface

> Scores are practice estimates, not official Pearson results.

## Architecture

```
React app  →  NestJS API  →  PostgreSQL
                  │
                  ├─→  Python scorer (FastAPI + Whisper)
                  └─→  Gemini API (used when the scorer is unavailable)
```

| Part | Stack |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, Zustand, TanStack Query, Capacitor |
| Backend | NestJS, TypeORM, PostgreSQL, Passport (JWT, Google), Swagger |
| Scorer | Python, FastAPI, Whisper, librosa, Gemini |
| Delivery | Docker Compose, Railway, Codemagic |

## Getting started

You need Node.js, Docker and a Gemini API key.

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

In `.env`, set `DB_PORT=5433`, `DB_PASSWORD=123456` and your `GEMINI_API_KEY`.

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

## Project structure

```
backend/         REST API
frontend/        Web and mobile app
python-scorer/   Speech recognition and scoring
docs/            Design references and working notes
```

To publish the Android app, see [PLAYSTORE_RELEASE.md](frontend/PLAYSTORE_RELEASE.md).
