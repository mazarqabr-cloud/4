# CHANGELOG

> Chronological change history.

---

## [Stage 3.1] — Audit fixes + database & auth foundation

### Fixed
- `.gitignore` contained unresolved git merge-conflict markers (`<<<<<<<` / `=======` / `>>>>>>>`), which made it partly ineffective. Resolved into one clean file; `tmp/` and `*.zip` are now ignored.
- `tmp/` (zip scripts + review packages) was committed to the repo. Removed.
- App booted with an empty or placeholder `JWT_SECRET`. Added env validation (`src/config/env.validation.ts`): missing, short (<32) or placeholder secrets now stop startup.
- `.env.example` files shipped fake-looking values (`devkey`, `devsecret`, `change-me...`). Replaced with empty values + instructions.
- `apps/api/src/database` was missing (flagged in MANIFEST.txt). Added `data-source.ts` + first migration.
- No route protection existed. Added global `JwtAuthGuard` (everything protected unless `@Public()`) + `RolesGuard` (RBAC).
- No rate limiting. Added `@nestjs/throttler` (100/min global, 5/min on login/register).
- No security headers. Added `helmet` on the API and security headers in `next.config.ts`.
- CSRF policy from the design doc was not implemented. Added `CsrfOriginMiddleware` (Origin, then Referer, reject if both missing).
- PWA had a manifest but no service worker. Added `public/sw.js` (never caches API/media/cross-origin), registration component and offline page.
- `<html lang="en" dir="ltr">` was hardcoded. Now derived from locale, with RTL support for fa/ar.
- Next.js `15.1.6` / React `19.0.0` pinned to old versions affected by published security advisories. Moved to patched release lines (`next ^15.5.9`, `react ^19.1.4`).
- API `typecheck` script was missing (CI called tsc directly). Added.

### Added
- Entities: `User`, `UserCredential`, `OAuthAccount`, `RefreshTokenFamily`, `RefreshToken`.
- Migration `1764700000000-CreateUserSystem` (6 tables incl. `purge_audit`, all constraints from STAGE_3_1_1_FINAL_DESIGN.md + `role` column for RBAC).
- Auth endpoints: `POST /auth/register`, `/auth/login`, `/auth/refresh` (rotation with User → Family → Token lock order and family-wide reuse detection), `/auth/logout`; `GET /users/me`.
- Password hashing with Node's built-in scrypt (no native build step, works on Alpine/proot arm64).
- Unit tests: password hashing, env validation, username normalisation, token hashing.
- CI: PostgreSQL 16 service, migrations up → down → up reversibility check.

---

## [Phase 2 — Stage 1.2] — CI workflow (GitHub Actions)

### Added
- `.github/workflows/ci.yml` — CI pipeline on Node 22: install (npm install, no lockfile yet), typecheck web+api, build web, build api, test api (`CI=1`). Independent steps for clear failures. No secrets included. Triggered on push to `main` and pull requests.
- Note: `package-lock.json` does not exist and cannot be generated in this environment (terminal/network unavailable). The workflow uses `npm install` instead of `npm ci` until a lockfile is committed.

## [Phase 2 — Stage 1.1] — Supplementary review fixes

### Changed
- `apps/api/src/main.ts` — CORS now reads allowed origins from the `CORS_ORIGINS` env var (comma-separated); falls back to localhost dev origins only when unset. No single hardcoded host.
- `apps/api/src/app.module.ts` — TypeORM `synchronize` is **never** enabled in production; in dev it is opt-in via `TYPEORM_SYNCHRONIZE` (default false).
- `.env.example`, `apps/api/.env.example` — added `CORS_ORIGINS` and `TYPEORM_SYNCHRONIZE`.

## [Phase 2 — Stage 1] — Infrastructure & skeleton (unverified)

### Added
- Monorepo root: `package.json` (npm workspaces), `.gitignore`, `.env.example`, `docker-compose.yml` (PostgreSQL + Redis), `README.md`.
- `apps/web` (Next.js 15 + React 19 + TS skeleton): `next.config.ts`, `tsconfig.json`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, `public/manifest.webmanifest` (PWA), `.env.example`.
- `apps/api` (NestJS + TS skeleton): `nest-cli.json`, `tsconfig.json`, `tsconfig.build.json`, `src/main.ts`, `src/app.module.ts`, module skeletons (`auth`, `users`, `matching`, `calls`, `reporting`, `moderation`, `ai-gateway`, `admin`, `i18n`, `health`), `test/jest-e2e.json`, `src/modules/health/health.controller.spec.ts`, `.env.example`.

### Known limitation
- **Terminal not initialized** — `npm install`, build, and tests were NOT executed. Skeleton is unverified. Tests will be run once the terminal is available.

## [Phase 1.3] — Encrypted backup & recovery workflow

### Added
- `PROJECT_MASTER.md` — added **Backup/Recovery** functional requirement, a **Backup & Restore** user flow, and core decision #12.
- `SECURITY.md` — added **§5.2 Encrypted backup & restore workflow** (encrypted blob export, passphrase restore, integrity check, honest non-guarantee, server boundary).
- `ARCHITECTURE.md` — added **§6.6 verification before archive entry** and **§6.7 Encrypted backup & restore**.

## [Phase 1.2] — Key-management & recording-composition resolution

### Changed
- `SECURITY.md` — rewrote §5.1 as a **per-platform KEK strategy**, with explicit restart recovery, browser-data-clear/reinstall behavior, user-controlled encrypted backup, rotation, and an honest "recovery not guaranteed without backup" statement.
- `ARCHITECTURE.md` — rewrote §6.1 with the exact composition pipeline and added §6.6 independent verification before archive entry.

## [Phase 1.1] — Architecture review revision

### Changed
- Full recording spec, AES-GCM key lifecycle, rolling archive, report workflow, location/matching filters, moderation + AI admin assistant, browser capability test matrix (ARCHITECTURE.md, SECURITY.md, DATA_RETENTION.md, MODERATION_POLICY.md, PLATFORM_COMPATIBILITY.md, DECISIONS.md, LOCALIZATION.md, TASKS.md, PROJECT_MASTER.md).

## [Phase 1] — Planning & Documentation (initial)

### Added
- PROJECT_MASTER.md, ARCHITECTURE.md, DECISIONS.md, DEVELOPMENT_RULES.md, TASKS.md, API_CONTRACTS.md, LOCALIZATION.md, SECURITY.md, DATA_RETENTION.md, MODERATION_POLICY.md, DEPLOYMENT.md, TESTING.md, PLATFORM_COMPATIBILITY.md, PWA_ARCHITECTURE.md, AGENTS.md.
