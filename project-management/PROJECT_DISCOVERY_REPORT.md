# PROJECT_DISCOVERY_REPORT.md

**Project:** Random Video Chat (`random-video-chat` monorepo)
**Repository:** `mazarqabr-cloud/4`
**Location:** `project-management/PROJECT_DISCOVERY_REPORT.md`
**Discovery date:** 2026-12-05
**Phase:** 1 — Repository discovery and onboarding
**Inspected branch heads:** `fix/audit-issues` @ `50cde376507c0e5d8a83401d0516b839eb33efd3`, `main` @ `66e41a942d8b08d773941a619e4c2617a9519741`, `project-management` @ `66e41a942d8b08d773941a619e4c2617a9519741`
**Method:** Read-only inspection through the GitHub API and raw file access: branch listing, commit lists per branch, per-commit file stats and patches, directory listings of every directory on `fix/audit-issues` and of the diverging directories on `main`, and direct reading of source, configuration and documentation files.
**Not done:** No clone, install, build, typecheck, lint, test, migration or server start was executed. Nothing in this report is runtime-verified.

---

## 0. Summary

The repository is an early-stage, web-first **random one-to-one video chat platform** (MiniChat-style): a Next.js PWA frontend and a NestJS modular-monolith API over PostgreSQL, in an npm-workspaces monorepo.

**What actually exists in code** (canonical branch): username/password authentication with rotating refresh tokens, a single user-profile route, a health route, a global JWT guard plus role guard, Origin/Referer CSRF middleware, rate limiting, environment validation, one database migration (six tables), and a minimal PWA shell (manifest, service worker, offline page, placeholder home page). **Everything that makes it a video chat product** (matching, calls/WebRTC, recording, reporting, moderation, admin, AI gateway, i18n, Google OAuth, location) exists only as empty `@Module({})` skeletons or as design documents.

**Canonical branch:** `fix/audit-issues`. It holds the only complete copy of the application code and all `project-management/` documents. `main` is a diverged sibling that lacks the security layer and most of the auth code, despite a commit message claiming the merge happened.

**Documentation state:** the 2026-12-04 reconciliation commit (`50cde376`) updated only `PROJECT_CONTEXT.md` and `project-management/README.md`. `VERIFIED_AUDIT_REPORT.md` and `REMEDIATION_ROADMAP.md` were not touched by it and still carry the pre-reconciliation counts and decision list. This is the "incompletely corrected" state the task describes; §9 documents the exact mismatches. Those files were preserved unchanged by this discovery.

---

## 1. Project overview

### 1.1 Purpose (verified from code and `PROJECT_MASTER.md`)

| Aspect | Finding | Evidence |
| --- | --- | --- |
| Product | Random one-to-one video chat, "conceptually similar to MiniChat" | `PROJECT_MASTER.md` §1; root `package.json` description |
| Delivery | Single responsive web app (PWA); later Capacitor (mobile) and Tauri/Electron (desktop) wrappers reusing the same code | `PROJECT_MASTER.md` §1 |
| Users | Anonymous members of the public who sign up to video-chat with random strangers; moderators/admins who review reports | `PROJECT_MASTER.md` §2; `role` column limited to `user` / `admin` in the migration |
| Stated scope | Accounts (Google OAuth + username/password), multilingual UI incl. RTL, location-based matching (country → region → city), WebRTC random video chat, automatic local encrypted recording (rolling archive of 10), reporting with encrypted evidence, AI-assisted moderation, admin panel with AI assistant | `PROJECT_MASTER.md` §2 |
| Current reality | Auth + user foundation and a PWA shell only. The home page literally reads "Skeleton stage — the product UI (auth, matching, calls, reporting) is built in later phases." | `apps/web/src/app/page.tsx` |

### 1.2 Project stage

The documents describe stages: Phase 1 (planning), Phase 2 stage 1 (skeleton), Stage 3.1 / 3.1.1 (database and auth foundation, audit fixes). The code matches **Stage 3.1**: the auth and database foundation is written; no product feature beyond it is.

### 1.3 Development environment (from `AGENTS.md`, consistent with code comments)

Development was done in an Alpine Linux proot environment on `android_arm64` ("Polydev mobile"), with Node 22, busybox shell, and a rule that servers bind `127.0.0.1`. This explains several code choices that look odd without context:

- `PasswordService` uses Node's built-in `scrypt` instead of argon2 because argon2 is a native addon that could not compile there (stated in the file's doc comment).
- `main.ts` defaults the bind host to `127.0.0.1` (overridable via `HOST`).
- `next.config.ts` sets `images: { unoptimized: true }` with the comment "Polydev/mobile".
- No `package-lock.json` is committed (CI comment: "Enable `cache: npm` once package-lock.json is committed").

---

## 2. Technology stack

Versions are the ranges declared in `package.json` files on `fix/audit-issues`. Installed versions are unknown because there is no lockfile.

| Layer | Technology | Declared in | Status in code |
| --- | --- | --- | --- |
| Monorepo | npm workspaces (`apps/*`), Node `>=20` | root `package.json` | Present |
| Frontend | Next.js `^15.5.9`, React `^19.1.4`, TypeScript `^5.7.0` (App Router) | `apps/web/package.json` | Shell only |
| Backend | NestJS `^10.4.0` (`core`, `common`, `platform-express`, `config`, `jwt`, `throttler`, `typeorm`) | `apps/api/package.json` | Used |
| Validation | `class-validator ^0.14.1`, `class-transformer ^0.5.1` | `apps/api/package.json` | Used (DTOs, env validation) |
| Security middleware | `helmet ^8.0.0`, `cookie-parser ^1.4.7` | `apps/api/package.json` | Used in `main.ts` |
| Database | PostgreSQL 16 via `pg ^8.13.0` and TypeORM `^0.3.20` | `apps/api/package.json`, `docker-compose.yml`, CI | Used; one migration |
| Cache / queue | Redis 7, `ioredis ^5.4.1` | `docker-compose.yml`, `apps/api/package.json` | **Declared only.** No Redis client usage found in any file read; no module imports it |
| Real-time media | LiveKit (WebRTC) | `.env.example` (`LIVEKIT_*`), `README.md` | **Not present in code.** No LiveKit dependency in either `package.json` |
| Object storage | S3-compatible | `.env.example` (`S3_*`) | **Not present in code.** No S3 SDK dependency |
| OAuth | Google | `.env.example` (`GOOGLE_*`), `oauth_account` table | **Not present in code** beyond the table and entity |
| AI | OpenAI / Anthropic via a provider-independent gateway | `.env.example` (`AI_PROVIDER`, keys) | **Not present in code.** Empty module, no SDK dependency |
| Testing | Jest + `@nestjs/testing` (API only) | `apps/api/package.json`, `jest.config.js` | 5 unit spec files; no e2e tests; no web tests |
| CI | GitHub Actions, Node 22, Postgres 16 service | `.github/workflows/ci.yml` | Present; triggers do **not** include pushes to `fix/audit-issues` |
| Local infra | Docker Compose (Postgres 16-alpine, Redis 7-alpine) | `docker-compose.yml` | Present |
| Deployment | Free-tier hosting intended | `DEPLOYMENT.md` | No Dockerfile, no deploy config, no IaC in repo |

---

## 3. Architecture

### 3.1 Intended architecture (from documents) versus actual

```mermaid
flowchart LR
  subgraph Client["Browser / PWA (apps/web)"]
    UI["Next.js App Router<br/>page.tsx placeholder"]
    SW["sw.js service worker"]
  end

  subgraph API["NestJS modular monolith (apps/api) — /api/v1"]
    MW["helmet · cookie-parser · ValidationPipe<br/>CsrfOriginMiddleware"]
    G["Global guards:<br/>ThrottlerGuard → JwtAuthGuard → RolesGuard"]
    AUTH["auth ✅"]
    USERS["users ✅ (GET /users/me)"]
    HEALTH["health ✅"]
    SK["matching · calls · reporting · moderation<br/>admin · ai-gateway · i18n<br/>❌ empty @Module({})"]
  end

  PG[("PostgreSQL 16<br/>6 tables")]
  R[("Redis 7<br/>declared, unused")]
  LK["LiveKit<br/>planned only"]
  S3["S3 evidence store<br/>planned only"]
  AI["AI providers<br/>planned only"]

  UI -. "no API calls yet" .-> MW
  MW --> G --> AUTH & USERS & HEALTH
  G --> SK
  AUTH --> PG
  USERS --> PG
  SK -.-> R
  SK -.-> LK
  SK -.-> S3
  SK -.-> AI
```

Solid lines are implemented code paths. Dotted lines are planned or declared but not implemented. Verified: the web app contains no `fetch` client or API module; `apps/web/src/lib/` holds only `i18n.ts` (three exports).

### 3.2 API request pipeline (verified in `main.ts` and `app.module.ts`)

```mermaid
sequenceDiagram
  participant C as Client
  participant E as Express (helmet, cookie-parser, CORS)
  participant M as CsrfOriginMiddleware
  participant T as ThrottlerGuard
  participant J as JwtAuthGuard
  participant R as RolesGuard
  participant V as ValidationPipe
  participant H as Controller

  C->>E: request to /api/v1/...
  E->>M: state-changing method?
  M-->>C: 403 origin_not_allowed (if Origin/Referer not allowed or both missing)
  M->>T: pass
  T-->>C: 429 (100/min global, 5/min register & login)
  T->>J: pass
  J-->>C: 401 missing/invalid_access_token (unless @Public())
  J->>R: req.user = {id, role}
  R-->>C: 403 insufficient_role (only if @Roles set)
  R->>V: whitelist + forbidNonWhitelisted + transform
  V->>H: DTO
  H-->>C: JSON
```

Bootstrapping facts (`apps/api/src/main.ts`): global prefix `api/v1`; CORS with credentials from `CORS_ORIGINS` (falls back to `http://127.0.0.1:3000` and `http://localhost:3000`); port from `PORT` or 3001; host from `process.env.HOST` or `127.0.0.1`; shutdown hooks enabled.

### 3.3 Authentication data flow (verified in `auth.controller.ts`, `auth.service.ts`, `auth.module.ts`)

```mermaid
flowchart TD
  REG["POST /auth/register (public, 5/min)"] --> CU["UsersService.createWithPassword<br/>scrypt hash → user + user_credential"]
  LOG["POST /auth/login (public, 5/min)"] --> VP["UsersService.verifyPassword"]
  CU --> ISS["Issue pair"]
  VP --> ISS
  ISS --> AT["Access JWT {sub, role}<br/>JWT_EXPIRES_IN default 15m<br/>returned in body"]
  ISS --> RT["Random refresh token<br/>stored as SHA-256 in refresh_token<br/>in a refresh_token_family"]
  RT --> CK["HttpOnly cookie refresh_token<br/>path /api/v1/auth, SameSite=lax,<br/>Secure only in production"]
  REF["POST /auth/refresh"] --> ROT["Rotate token in family<br/>reuse → family revoked"]
  OUT["POST /auth/logout"] --> REV["Revoke token/family, clear cookie"]
```

The `role` claim from the JWT is trusted until the token expires; there is no per-request database check. This is already recorded in the audit (SEC-05) and is mentioned here only to explain the data flow.

### 3.4 Database schema (verified in `1764700000000-CreateUserSystem.ts` and entities)

```mermaid
erDiagram
  user ||--o| user_credential : "password login"
  user ||--o{ oauth_account : "Google (table only)"
  user ||--o{ refresh_token_family : "sessions"
  refresh_token_family ||--o{ refresh_token : "rotation chain"
  refresh_token |o--o| refresh_token : "replaced_by_token_id"
  purge_audit }o--|| user : "deletion audit (no code uses it)"

  user {
    uuid id PK
    varchar username
    varchar username_normalized
    varchar display_name
    varchar avatar_key
    varchar preferred_language
    varchar role "CHECK user|admin"
    varchar status "active|suspended|banned|pending_deletion|deleted"
    timestamptz pending_deletion_at
    timestamptz deleted_at
  }
```

`synchronize` is `false` in `data-source.ts`; the runtime `TypeOrmModule` configuration lives separately in `app.module.ts`, and the comment in `data-source.ts` says the two "must stay in sync" by hand. There is no entity for `purge_audit` among the entity files listed (entities exist for `user`, `user_credential`, `oauth_account`, `refresh_token`, `refresh_token_family`). The exact relationship of `purge_audit` to `user` is not confirmed; the diagram edge is an assumption from the table name.

### 3.5 Frontend (verified)

| File | What it does |
| --- | --- |
| `src/app/layout.tsx` | Root layout; sets `<html lang dir>` from `DEFAULT_LOCALE` via `dirFor()`; registers the service worker; metadata links the manifest |
| `src/app/page.tsx` | Static placeholder text; no interactivity |
| `src/app/sw-register.tsx` | Client component that registers `/sw.js` |
| `src/app/globals.css` | Base styles |
| `src/lib/i18n.ts` | `RTL_LOCALES` set, `DEFAULT_LOCALE` from `NEXT_PUBLIC_DEFAULT_LOCALE`, `dirFor()` |
| `public/sw.js` | Pre-caches offline page and icons; network-first navigations with offline fallback; cache-first for `/_next/static` and `/icons`; never handles non-GET, cross-origin or `/api/` |
| `public/offline.html`, `manifest.webmanifest`, `icons/icon-192.png`, `icons/icon-512.png` | PWA assets |
| `next.config.ts` | Security headers (nosniff, DENY framing, referrer policy, `Permissions-Policy: camera=(self), microphone=(self), geolocation=()`), no-cache for `sw.js` |

### 3.6 Real-time functionality

**None exists.** No WebSocket gateway, no `@nestjs/websockets` or `socket.io` dependency, no LiveKit SDK, no WebRTC code on the client. The only traces are `LIVEKIT_*` and `NEXT_PUBLIC_LIVEKIT_URL` in `.env.example` and the skeleton comment in `calls.module.ts`.

---

## 4. Branch inventory

### 4.1 Branch table (verified 2026-12-05)

| Branch | HEAD | Matches previously known? | Protected (API flag) | Commits on branch | Unique commits vs. common ancestor | Purpose (evidence-based) |
| --- | --- | --- | --- | --- | --- | --- |
| `fix/audit-issues` | `50cde376507c0e5d8a83401d0516b839eb33efd3` | Yes | `false` | 18 | 17 | Canonical working branch: all application code and all `project-management/` docs |
| `main` | `66e41a942d8b08d773941a619e4c2617a9519741` | Yes | `false` | 4 | 3 | Default-looking branch; contains a weaker, partial copy of the Stage 3.1 work plus the original audit file |
| `project-management` | `66e41a942d8b08d773941a619e4c2617a9519741` | Yes | `false` | 4 (same as `main`) | 0 | Stray artefact of a workspace-setup attempt; identical to `main`; no unique work |

Common ancestor: `662e2b2086f4b381cf302d46419c426b7279c811` ("Initial project upload", 2026-12-01). Both commit lists end at this commit and neither branch contains the other's later commits, so the branches are **diverged siblings**, not ahead/behind. This was derived from the per-branch commit lists; a GitHub compare call was not made.

Tags: none. Releases: none. Pull requests: the list endpoint returned zero open or closed pull requests. No merge commit exists on any branch.

Protection: only the branch-listing `protected` flag was checked. Repository rulesets and organisation policies were not inspected.

### 4.2 Branch relationship

```mermaid
gitGraph
  commit id: "662e2b2 Initial project upload"
  branch fix/audit-issues
  checkout fix/audit-issues
  commit id: "33da1fe fix: merge markers, DB, auth"
  commit id: "0e7896b feat(api): auth module"
  commit id: "a2b4bf2 feat(api): guards, CI"
  commit id: "bf942fc feat(web): SW, offline"
  commit id: "bc01c4b fix(api): IsNull, pgcrypto"
  commit id: "a2ce516..7cab5fa remove tmp/ (x6)"
  commit id: "b7b9355 audit baseline"
  commit id: "42e3094 pm README"
  commit id: "deac00a verified audit"
  commit id: "9953747 project context"
  commit id: "d75f994 roadmap"
  commit id: "50cde37 reconcile docs"
  checkout main
  commit id: "b404b45 'merge' auth/db/security"
  commit id: "b91a7ae FINAL_COMPREHENSIVE_AUDIT.txt"
  commit id: "66e41a9 audit report"
  branch project-management
```

### 4.3 What differs between `main` and `fix/audit-issues` (verified by directory listing)

| Path | `fix/audit-issues` | `main` |
| --- | --- | --- |
| `apps/api/src/common/` (guards, decorators, CSRF middleware, `PasswordService`) | Present | **Absent** |
| `apps/api/src/config/env.validation.ts` | Present | **Absent** |
| `apps/api/src/modules/auth/` | controller, service, module, DTOs, entities, spec | `auth.module.ts` (612 B) and entities only |
| `apps/api/src/modules/users/` | controller, service, module, entities, spec | `users.module.ts` (194 B) and entities only |
| `apps/api/src/app.module.ts` | 2,968 B; env validation, throttler, global guards, CSRF middleware | 1,783 B; none of those |
| `apps/api/src/main.ts` | 1,383 B; helmet, cookie-parser, `HOST` override | 1,103 B |
| `apps/api/src/database/data-source.ts` | 897 B | 546 B |
| `apps/web/src/lib/i18n.ts`, `app/sw-register.tsx` | Present | **Absent** |
| `apps/web/public/sw.js`, `offline.html` | Present | **Absent** |
| `.github/workflows/ci.yml` | 1,811 B (Postgres service) | 997 B |
| `.env.example` | 1,522 B | 1,076 B |
| `CHANGELOG.md` | 6,120 B | 6,231 B (different content) |
| `FINAL_COMPREHENSIVE_AUDIT.txt` | **Absent** | Present (58,563 B) |
| `tmp/` (zip scripts, `review_package/`, `review_package_env/`) | Removed | **Present** |
| `project-management/` | Present (4 docs + this report) | **Absent** |

Commit `b404b459` on `main` is titled "fix: merge audited auth, database, security and PWA foundation" but is a normal single-parent commit touching 146 additions / 81 deletions; it is not a Git merge and does not bring in the `fix/audit-issues` tree.

### 4.4 Canonical branch decision

**`fix/audit-issues` is canonical**, based on:

1. It contains the only complete implementation of every feature that exists (auth flow, guards, env validation, service worker).
2. All `project-management/` documents live only there, and `PROJECT_CONTEXT.md` §3 names it canonical.
3. `main` lacks code that its own commit message claims it contains.
4. All Stage 3.1 commit history (feature, fix and cleanup commits) is on it.

**Caveat:** CI only runs on pushes to `main` and on pull requests. No pull request exists, so CI has never run against the canonical branch. Which branch becomes the release line is an open user decision (D-A in the roadmap), not a discovery conclusion.

---

## 5. Repository directory and file map

Map of `fix/audit-issues` @ `50cde376`. Sizes in bytes where listed by the API. "Why it exists" is the reason found in code comments or documents, not a guess, unless marked *(inferred)*.

### 5.1 Root

| Path | Size | What it is | Why it exists |
| --- | --- | --- | --- |
| `package.json` | — | Workspace root, scripts `dev:*`, `build:*`, `test:api`, `lint`, `typecheck` | Single install and command surface for both apps |
| `docker-compose.yml` | — | Postgres 16 + Redis 7 for local dev, with healthchecks | Local dependencies; comment says optional on Polydev mobile |
| `.env.example` | 1,522 | Template for all env vars (API, DB, Redis, LiveKit, S3, Google, JWT, AI, web) | Documents the env contract; empty secret values by design (CHANGELOG) |
| `.gitignore` | 399 | Ignores deps, builds, env files, `tmp/`, `*.zip`, Polydev backups | Merge-conflict markers in it were fixed in Stage 3.1 |
| `.github/workflows/ci.yml` | 1,811 | Install, typecheck, build, test with Postgres service | CI outside the mobile sandbox |
| `README.md` | — | Layout, stack, getting started, API table | Developer entry point |
| `AGENTS.md` | 1,938 | Environment notes and standing cautions for AI agents | Work is done by stateless agents in a constrained sandbox |
| `PROJECT_MASTER.md` | — | Product vision, scope, requirements | Planning source of truth; status line says "No application code has been written yet", which is stale |
| `ARCHITECTURE.md` | 26,205 | Architecture design (recording, matching, moderation, etc.) | Phase 1 design output |
| `API_CONTRACTS.md` | 3,840 | Planned API contracts | Design |
| `DECISIONS.md` | 5,521 | Architecture decision log | Design |
| `SECURITY.md` | — | Security design incl. key management | Design |
| `DATA_RETENTION.md` | 2,434 | Retention rules | Design |
| `MODERATION_POLICY.md` | 3,222 | Moderation rules | Design |
| `LOCALIZATION.md` | 2,687 | i18n design | Design |
| `PLATFORM_COMPATIBILITY.md` | 4,754 | Browser/device capability matrix | Design (recording is platform-sensitive) |
| `PWA_ARCHITECTURE.md` | — | PWA design | Design |
| `DEPLOYMENT.md` | 2,195 | Hosting plan (free tiers) | Design |
| `DEVELOPMENT_RULES.md` | 2,297 | Working rules for contributors/agents | Process |
| `TESTING.md` | — | Testing policy | Process |
| `TASKS.md` | — | Completed / pending task list | Progress tracking (partly stale per `PROJECT_CONTEXT.md`) |
| `CHANGELOG.md` | 6,120 | Stage 3.1 change history | History |
| `PROJECT_AUDIT_REPORT.md` | — | An earlier audit report | `PROJECT_CONTEXT.md` §4 marks it "DO NOT RELY ON THIS FILE" (contradicts the code; Persian) |
| `STAGE_3_1_1_REVIEW_PACKAGE.zip` | — | Binary review package | *(inferred)* Generated for an external review of Stage 3.1.1. It is committed even though `.gitignore` now ignores `*.zip` (ignore rules do not untrack existing files). Contents not inspected |
| `docs/database/STAGE_3_1_1_FINAL_DESIGN.md` | 14,391 | Database design contract for Stage 3.1.1 | Referenced by the migration and CSRF middleware comments as the spec. Reported in Persian by `PROJECT_CONTEXT.md`; not re-read in this session |

### 5.2 `apps/api/` (NestJS backend)

| Path | Responsibility |
| --- | --- |
| `package.json` | Scripts incl. `migration:run/revert/show/generate` via `typeorm-ts-node-commonjs` |
| `nest-cli.json`, `tsconfig*.json` | Nest build configuration |
| `jest.config.js` | Unit-test configuration |
| `.env.example` (623 B) | API-local env template; coexists with the root one (two templates is an open decision, D-E) |
| `test/jest-e2e.json` | e2e Jest config. **No e2e test files exist** |
| `src/main.ts` | Bootstrap: prefix, helmet, cookies, validation, CORS, host/port |
| `src/app.module.ts` | Root module: env validation, throttler, TypeORM, global guards, CSRF middleware, imports all ten feature modules |
| `src/config/env.validation.ts` (+ spec) | Runtime env contract; refuses weak or short `JWT_SECRET` |
| `src/common/common.module.ts` | Global module exporting `PasswordService` |
| `src/common/password.service.ts` (+ spec) | scrypt hashing with self-describing format |
| `src/common/guards/jwt-auth.guard.ts` | Deny-by-default bearer JWT guard |
| `src/common/guards/roles.guard.ts` | Role check driven by `@Roles()` |
| `src/common/decorators/` | `@Public()`, `@Roles()`, `@CurrentUser()` |
| `src/common/middleware/csrf-origin.middleware.ts` | Origin/Referer check for non-safe methods |
| `src/database/data-source.ts` | TypeORM CLI data source (separate from runtime config) |
| `src/database/migrations/1764700000000-CreateUserSystem.ts` | The only migration: six tables with CHECK constraints |
| `src/modules/auth/` | Controller, service, module, `login.dto.ts`, `register.dto.ts`, refresh-token entities, one spec (hashing only) |
| `src/modules/users/` | Controller (`GET /users/me`), service, module, three entities, one spec |
| `src/modules/health/` | `GET /health` liveness, one spec |
| `src/modules/{matching,calls,reporting,moderation,admin,ai-gateway,i18n}/` | One file each: an empty `@Module({})` with a comment describing future work |

### 5.3 `apps/web/` (Next.js frontend)

See §3.5. Also `package.json` (scripts `dev`, `build`, `start`, `lint`, `typecheck`), `tsconfig.json`, `next.config.ts`, `.env.example` (136 B).

### 5.4 `project-management/`

| File | Size | Last commit touching it | Role |
| --- | --- | --- | --- |
| `README.md` | 8,606 | `50cde376` | Workspace rules and document index |
| `PROJECT_CONTEXT.md` | 27,528 | `50cde376` | Stateless-agent handoff; most recently reconciled |
| `VERIFIED_AUDIT_REPORT.md` | 57,228 | `deac00ab` | Verified audit findings register (63 + 6) |
| `REMEDIATION_ROADMAP.md` | 35,506 | `d75f9940` | Phases 0–7 plan |
| `PROJECT_DISCOVERY_REPORT.md` | — | this commit | This report |

### 5.5 Present only on `main`

| Path | Note |
| --- | --- |
| `FINAL_COMPREHENSIVE_AUDIT.txt` | Original audit (58,563 B). Superseded by `VERIFIED_AUDIT_REPORT.md` where they differ; tracked as NEW-02 |
| `tmp/create_zip.js`, `tmp/make_zip.js`, `tmp/make_proper_zip.js` | Scripts that built review zip packages. Removed from `fix/audit-issues` by six "chore: remove tmp/" commits |
| `tmp/review_package/`, `tmp/review_package_env/` | Review package staging directories. Contents not inspected; a directory named `review_package_env` should be checked for real env values before any further handling |

---

## 6. Feature implementation status

Status categories: **Implemented** (code path exists end to end, static reading only), **Partial**, **Skeleton** (module or table only), **Planned** (documents only), **Abandoned**, **Unverifiable**.

| Feature | Status | Evidence |
| --- | --- | --- |
| Username/password registration and login | Implemented | `auth.controller.ts`, `auth.service.ts`, `users.service.ts`, DTOs |
| Refresh-token rotation with reuse detection, logout | Implemented | `auth.service.ts`, token entities, migration |
| Current-user profile (`GET /users/me`) | Implemented | `users.controller.ts` |
| Health check | Implemented | `health.controller.ts` |
| Global auth guard, RBAC guard | Implemented (no route uses `@Roles` yet) | `common/guards/` |
| CSRF Origin/Referer check | Implemented | `csrf-origin.middleware.ts` |
| Rate limiting | Implemented | `app.module.ts`, `@Throttle` on register/login |
| Env validation | Implemented | `env.validation.ts` |
| Database schema (users, credentials, OAuth accounts, tokens, purge audit) | Implemented | one migration |
| PWA installability and offline page | Implemented | manifest, `sw.js`, `offline.html`, `sw-register.tsx` |
| Google OAuth | Skeleton | `oauth_account` table/entity, env vars; no strategy, route or dependency |
| Profile editing, avatars | Skeleton | `display_name`, `avatar_key` columns; no routes; no storage code |
| Account deletion lifecycle | Skeleton | `pending_deletion_at`, `deleted_at`, `purge_audit`; no service code found |
| User suspension/ban enforcement | Partial | `status` column exists; whether login/refresh checks it is not verified line by line in this session |
| Multilingual UI, auto-detection, RTL | Partial | `dirFor()` and `RTL_LOCALES` only; no catalogs, no detection; API `i18n` module empty |
| Location-based matching | Planned | Empty `matching` module; `Permissions-Policy` sets `geolocation=()` |
| Random matchmaking queue | Planned | Empty `matching` module; Redis unused |
| WebRTC video calls (LiveKit) | Planned | Empty `calls` module; no SDK |
| Local encrypted recording (rolling archive) | Planned | Documents only (`ARCHITECTURE.md`, `SECURITY.md`, `DATA_RETENTION.md`) |
| Reporting with encrypted evidence | Planned | Empty `reporting` module; no S3 code |
| Moderation, appeals | Planned | Empty `moderation` module |
| Admin panel and AI admin assistant | Planned | Empty `admin` module; no admin UI |
| AI gateway | Planned | Empty `ai-gateway` module |
| Native mobile / desktop wrappers | Planned | No Capacitor, Tauri or Electron files |
| Frontend product UI (login, chat, settings) | Planned | `page.tsx` placeholder |
| Review-package zip tooling | Abandoned | `tmp/` scripts removed on canonical branch; still on `main` |
| Build, typecheck, tests passing | Unverifiable | Never executed against the canonical branch; CI never ran there |

```mermaid
pie title Stated scope items by status (count of rows above, excluding tooling and verification rows)
  "Implemented" : 10
  "Partial" : 2
  "Skeleton" : 3
  "Planned" : 10
```

---

## 7. Commit history overview

### 7.1 `fix/audit-issues` (newest first, 18 commits, single author `mazarqabr-cloud`)

| SHA | Date (UTC) | Message | Kind |
| --- | --- | --- | --- |
| `50cde376` | 2026-12-04 20:06 | docs: reconcile audit findings and project documentation | Docs (only `PROJECT_CONTEXT.md`, `project-management/README.md`) |
| `d75f9940` | 2026-12-04 01:36 | docs: add dependency-aware remediation roadmap | Docs |
| `99537478` | 2026-12-04 01:34 | docs: add persistent project context handoff | Docs |
| `deac00ab` | 2026-12-04 01:32 | docs: add verified audit report | Docs |
| `42e30940` | 2026-12-04 01:28 | docs: add project-management workspace README | Docs |
| `b7b93558` | 2026-12-03 04:38 | docs: changelog for audit fixes | **Audit baseline** |
| `7cab5faf`, `dcc19e1a`, `2040b347` | 2026-12-03 04:37–04:38 | chore: remove tmp/ review package from repo | Cleanup |
| `89c59950`, `9b18900d`, `a2ce5160` | 2026-12-03 04:37 | chore: remove tmp/ build scripts from repo | Cleanup |
| `bc01c4b8` | 2026-12-03 04:37 | fix(api): use IsNull() in update criteria, property paths in query builder; drop pgcrypto requirement | Code |
| `bf942fc7` | 2026-12-03 04:35 | feat(web): service worker + registration, offline page, RTL-ready layout; bump Next/React to patched lines | Code |
| `a2b4bf28` | 2026-12-03 04:34 | feat(api): wire global guards, throttling, helmet, cookies, env validation; migration scripts; tests; CI with Postgres | Code |
| `0e7896b4` | 2026-12-03 04:32 | feat(api): auth module (register/login/refresh rotation/logout), users service, JWT guard, RBAC, env validation, rate limiting, helmet, CSRF origin check | Code |
| `33da1fe5` | 2026-12-03 04:29 | fix: resolve merge-conflict markers, add DB layer (entities + migrations), auth, security hardening | Code |
| `662e2b20` | 2026-12-01 20:28 | Initial project upload | Shared root |

The commit cadence (many commits within minutes, one file per "remove tmp/" commit) is consistent with file-by-file writes through the GitHub API rather than local Git usage *(inferred)*.

**Since the audit baseline `b7b9355`, only files under `project-management/` have changed.** Verified for `50cde376` from its file stats; for `42e3094`–`d75f994` from the commit messages and from the per-file commit history of the two older documents. The audit findings therefore still describe the current application code.

### 7.2 `main` (4 commits)

| SHA | Date (UTC) | Message | Note |
| --- | --- | --- | --- |
| `66e41a94` | 2026-12-03 22:04 | Add comprehensive project audit report | Web UI commit; modifies `FINAL_COMPREHENSIVE_AUDIT.txt` (+2,395 lines) |
| `b91a7ae4` | 2026-12-03 22:02 | Create FINAL_COMPREHENSIVE_AUDIT.txt | Web UI commit |
| `b404b459` | 2026-12-03 05:18 | fix: merge audited auth, database, security and PWA foundation | Not a merge; partial copy (see §4.3) |
| `662e2b20` | 2026-12-01 20:28 | Initial project upload | Shared root |

---

## 8. Existing documentation inventory

| Document | Branch(es) | Category | Current reliability (from this discovery plus `PROJECT_CONTEXT.md` §4) |
| --- | --- | --- | --- |
| `project-management/README.md` | canonical | Workspace rules | Current (reconciled 2026-12-04) |
| `project-management/PROJECT_CONTEXT.md` | canonical | Handoff | Current; the most recently reconciled document |
| `project-management/VERIFIED_AUDIT_REPORT.md` | canonical | Audit register | Findings valid; **summary counts and some cross-references not yet reconciled** (§9) |
| `project-management/REMEDIATION_ROADMAP.md` | canonical | Plan | Plan valid; **decision list and baseline header not yet reconciled** (§9) |
| `FINAL_COMPREHENSIVE_AUDIT.txt` | `main` only | Original audit | Superseded where it differs |
| `PROJECT_AUDIT_REPORT.md` | both | Earlier audit | Do not rely on (contradicts code) |
| `PROJECT_MASTER.md` | both | Vision and scope | Scope valid; status line stale |
| `ARCHITECTURE.md`, `SECURITY.md`, `API_CONTRACTS.md`, `DECISIONS.md`, `DATA_RETENTION.md`, `MODERATION_POLICY.md`, `LOCALIZATION.md`, `PLATFORM_COMPATIBILITY.md`, `PWA_ARCHITECTURE.md`, `DEPLOYMENT.md` | both (identical blob SHAs where compared) | Design | Design intent; several known drifts from code are recorded in the audit (e.g. `SECURITY.md` says argon2id) |
| `DEVELOPMENT_RULES.md`, `TESTING.md`, `AGENTS.md` | both | Process | Current |
| `README.md` | both (content differs) | Developer guide | Canonical version matches the code layout |
| `CHANGELOG.md`, `TASKS.md` | both (CHANGELOG differs) | History | Partly stale |
| `docs/database/STAGE_3_1_1_FINAL_DESIGN.md` | both | DB contract | Persian; missing `role` column per audit NEW-06 |

Root design documents were inventoried by name and size; most were not re-read in full during this discovery because the audit already covers their accuracy.

---

## 9. Current state of the audit report and roadmap (preserved, not edited)

Neither file was modified by this discovery. The reconciliation commit `50cde376` changed only `PROJECT_CONTEXT.md` and `project-management/README.md`. The following mismatches between those reconciled files and the two unreconciled ones were verified by reading all four:

| Topic | `PROJECT_CONTEXT.md` (reconciled) | `VERIFIED_AUDIT_REPORT.md` (unreconciled) | `REMEDIATION_ROADMAP.md` (unreconciled) |
| --- | --- | --- | --- |
| Finding status counts | 58 CONFIRMED, 3 PARTIALLY CONFIRMED, 2 CONDITIONAL; duplicates tracked as a separate field (5 duplicate relationships) | Executive summary: "55 are CONFIRMED, 3 are PARTIALLY CONFIRMED, 2 are CONDITIONAL… and 3 are duplicates" | Refers to "63 original + 6 new" without status counts |
| Blocking decisions | Five decisions D-A to D-E; D-A, D-B, D-C, D-E block Phase 1; D-D (evidence encryption) does not | — | Summary: "Four decisions need the user's approval before Phase 1: branch reconciliation, domain topology, access-token revocation model, and the evidence encryption protocol" |
| Head reference | Baseline `b7b9355`, previous head `d75f994`, reconciliation commit described | Verified at baseline | Header: "Baseline: `fix/audit-issues` @ `b7b9355…`" only |
| `HOST` binding | Corrected: default `127.0.0.1`, overridable via `HOST` (CFG-03) | Not re-checked line by line in this session | Not re-checked |
| Branch count | Three branches | Not re-checked | Not re-checked |

`PROJECT_CONTEXT.md` itself states that `VERIFIED_AUDIT_REPORT.md` §4.1 is "the single authoritative finding register" and that "no other document may introduce a competing count". At present the handoff carries different counts from the register's own summary, so either §4.1 already holds the corrected figures and only the executive summary lags, or §4.1 also needs correction. The file is 57 KB and the full §4.1 table was not completely read through the tool output, so **which of the two is true is unresolved** and belongs to the next phase.

---

## 10. Technical and structural concerns

These are discovery-level observations about structure and repository hygiene. Security and code-quality findings are already covered by `VERIFIED_AUDIT_REPORT.md` and are not repeated; where a concern overlaps a known finding, its ID is cited.

1. **Diverged branches with a misleading "merge" commit** (NEW-01). `main` looks like the default branch but holds the weaker tree.
2. **CI never runs on the canonical branch.** `ci.yml` triggers on `push` to `main` and on `pull_request`; there are zero pull requests. Every green run so far tested `main` (CI-03).
3. **No lockfile** (CI-01). Builds are not reproducible; CI caching is disabled for this reason.
4. **Committed binary archive** `STAGE_3_1_1_REVIEW_PACKAGE.zip` at the root on both branches, despite `*.zip` in `.gitignore`. Its contents were not inspected; it may duplicate source or contain env files.
5. **`tmp/review_package_env/` on `main`.** The name suggests environment files. Not opened in this discovery (to avoid exposing secrets); needs a careful, secret-safe check.
6. **Two `.env.example` files** (root and `apps/api/`) with different contents, plus a third in `apps/web/`. Which one the API actually loads is an open decision (CFG-01 / D-E).
7. **Seven empty modules imported into `AppModule`.** Harmless at runtime but they make the module tree look more complete than it is.
8. **`ioredis` declared but unused**; Redis runs in docker-compose for nothing yet.
9. **Duplicate TypeORM configuration** (`data-source.ts` for the CLI, `app.module.ts` for runtime) kept in sync manually.
10. **`purge_audit` table has no entity or code** using it.
11. **e2e configuration without e2e tests** (`test/jest-e2e.json` only); the web app has no tests at all.
12. **Documentation sprawl at the root**: 18 Markdown/text files at the top level alongside `docs/` and `project-management/`, with no index tying them together except `PROJECT_CONTEXT.md` §4 and §11.
13. **Non-English documents** (`PROJECT_AUDIT_REPORT.md`, `docs/database/STAGE_3_1_1_FINAL_DESIGN.md`) against the project's English-only rule (NEW-05).
14. **Stray branch** `project-management` with no unique work (identical to `main`).
15. **Original audit file only on `main`** (NEW-02); it is not on the branch it audits.
16. **Partially reconciled documentation** inside `project-management/` (§9).

---

## 11. Uncertainties and remaining discovery gaps

| # | Gap | Why it matters | How to close |
| --- | --- | --- | --- |
| U1 | Nothing has been built, typechecked, linted, tested or migrated | Implementation status is static-only | Clone, `npm install`, run the commands in `PROJECT_CONTEXT.md` §12 Step 4 against Postgres 16; record output |
| U2 | Whether `VERIFIED_AUDIT_REPORT.md` §4.1 already carries the corrected counts | Decides how large the next correction phase is | Read §4.1 in full and count statuses |
| U3 | Contents of `STAGE_3_1_1_REVIEW_PACKAGE.zip` | Could contain secrets or stale code | Download and list entries without extracting env values |
| U4 | Contents of `tmp/review_package/` and `tmp/review_package_env/` on `main` | Possible secret exposure in history | Secret-safe listing; run secret scanning on those files |
| U5 | Branch protection beyond the `protected` flag | Rulesets could block future pushes | Inspect repository rulesets in GitHub settings |
| U6 | Whether login/refresh enforce `user.status` (suspended/banned) | Determines whether bans work | Read `auth.service.ts` and `users.service.ts` in full |
| U7 | Exact ESLint setup | `lint` script exists; audit says no config (CI-04) | Search for ESLint config files in both apps |
| U8 | Full text of root design documents | Only names, sizes and selected excerpts were read | Read in a documentation phase if needed |
| U9 | The full `main` versions of `ci.yml`, `.env.example`, `CHANGELOG.md` | Needed for a branch reconciliation plan | Diff each file between branches |
| U10 | Divergence computed from commit lists, not a compare call | Low risk, but unconfirmed by the compare API | Run a GitHub compare `main...fix/audit-issues` |
| U11 | GitHub Actions run history | Audit reports four runs on `main`; not re-checked | Inspect the Actions tab or runs API |

---

## 12. Next steps

1. Present decisions D-A (branch reconciliation, including the stray `project-management` branch and `FINAL_COMPREHENSIVE_AUDIT.txt`), D-B, D-C and D-E to the project owner; they block remediation Phase 1.
2. In the documentation-correction phase, reconcile `VERIFIED_AUDIT_REPORT.md` and `REMEDIATION_ROADMAP.md` with `PROJECT_CONTEXT.md` using the mismatch table in §9, keeping original content and recording each change.
3. Close gaps U3 and U4 (archives and `tmp/review_package_env/`) with a secret-safe inspection before anyone shares or merges `main`.
4. Establish a real build and test baseline on `fix/audit-issues` (U1) and record the verbatim output in a dated file in `project-management/`.
5. Make CI run on the canonical branch (roadmap Phase 0) so future fixes can be proven.
6. Update `project-management/README.md` §2 to list this report (deliberately not done in this commit to keep the change to one new file).
