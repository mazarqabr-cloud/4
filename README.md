# Random Video Chat

Scalable, secure, multiplatform **random video chat** platform (web-first).

## Repository layout

```
apps/
  web/   Next.js + React + TypeScript frontend (PWA)
  api/   NestJS + TypeScript backend (modular monolith)
    src/database/            TypeORM data-source + migrations
    src/common/              guards, decorators, middleware, password hashing
    src/modules/auth         register / login / refresh rotation / logout
    src/modules/users        user, credential and OAuth entities + /users/me
```

## Stack

- **Frontend:** Next.js 15, React 19, TypeScript, PWA (manifest + service worker)
- **Backend:** NestJS 10, TypeScript (modular monolith)
- **Data:** PostgreSQL 16 (TypeORM migrations), Redis (ioredis)
- **Real-time media:** WebRTC via LiveKit (later stage)
- **Evidence storage:** S3-compatible object storage (later stage)
- **AI:** provider-independent gateway (skeleton)

## Getting started

```bash
# 1. env - then set JWT_SECRET (required, min 32 chars)
cp .env.example .env
openssl rand -base64 48   # paste into JWT_SECRET

# 2. local dependencies (PostgreSQL + Redis)
docker compose up -d

# 3. install
npm install

# 4. create the database schema
npm run migration:run --workspace @chat/api

# 5. run (two terminals)
npm run dev:web   # http://127.0.0.1:3000
npm run dev:api   # http://127.0.0.1:3001/api/v1/health
```

## API (stage 3.1)

| Method | Path | Auth | Notes |
|---|---|---|---|
| GET | /api/v1/health | public | liveness |
| POST | /api/v1/auth/register | public | 5 req/min/IP; sets HttpOnly refresh cookie |
| POST | /api/v1/auth/login | public | 5 req/min/IP |
| POST | /api/v1/auth/refresh | cookie | rotates refresh token; reuse burns the family |
| POST | /api/v1/auth/logout | cookie | revokes the family |
| GET | /api/v1/users/me | Bearer | current profile |

State-changing requests must carry an allowed `Origin` (or `Referer`) header (CSRF defence).

> **Status:** foundations stage. Matching, calls, recording, reporting and moderation are not implemented yet.
> See `PROJECT_MASTER.md` / `ARCHITECTURE.md` for the full design.
