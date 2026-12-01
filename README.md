# Random Video Chat

Scalable, secure, multiplatform **random video chat** platform (web-first).

## Repository layout

```
apps/
  web/   Next.js + React + TypeScript frontend (PWA)
  api/   NestJS + TypeScript backend (modular monolith)
```

## Stack

- **Frontend:** Next.js, React, TypeScript, PWA
- **Backend:** NestJS, TypeScript (modular monolith)
- **Data:** PostgreSQL (TypeORM), Redis (ioredis)
- **Real-time media:** WebRTC via LiveKit
- **Evidence storage:** S3-compatible object storage
- **AI:** provider-independent gateway (skeleton)

## Getting started (requires Docker for local PG/Redis)

```bash
# 1. env
cp .env.example .env

# 2. local dependencies (PostgreSQL + Redis)
docker compose up -d

# 3. install
npm install

# 4. run (two terminals)
npm run dev:web   # http://127.0.0.1:3000
npm run dev:api   # http://127.0.0.1:3001/api/v1/health
```

> **Status:** skeleton stage. No product features implemented yet.
> See `PROJECT_MASTER.md` / `ARCHITECTURE.md` for the full design.
