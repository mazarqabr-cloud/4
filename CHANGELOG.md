# CHANGELOG

> Chronological change history.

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
- `SECURITY.md` — rewrote §5.1 as a **per-platform KEK strategy** (Android/iOS PWA via passphrase-derived PBKDF2; future Android/iOS native wrappers via Keystore/Keychain), with explicit restart recovery, browser-data-clear/reinstall behavior, user-controlled encrypted backup, rotation, and an honest "recovery not guaranteed without backup" statement.
- `ARCHITECTURE.md` — rewrote §6.1 with the exact composition pipeline (Web Audio API audio mix, canvas video composition, single MediaRecorder), sync/missing-track/reconnect/interruption handling, and added §6.6 independent verification before archive entry; §6.2 now references SECURITY.md §5.1.

## [Phase 1.1] — Architecture review revision

### Changed
- `ARCHITECTURE.md` — added full recording spec (§6.1–6.5: lifecycle, both-participant capture of local+remote streams, AES-GCM key management, storage/rolling archive, failure/incomplete/quota handling, recovery); added §11 Location & matchmaking filters, §12 Reporting workflow, §13 Moderation & AI admin assistant, §14 Browser capability verification & test matrix; added pending decisions 7–9.
- `SECURITY.md` — added §5.1 encryption key lifecycle and §5b reporting/evidence security.
- `DATA_RETENTION.md` — expanded §1 with configurable rolling archive, deletion trigger, eligibility rules, and §1.1 failure/quota handling.
- `MODERATION_POLICY.md` — expanded §2 reporting workflow (offender ID, metadata, anti-abuse), clarified §3 AI review, added §6 AI administrative assistant.
- `PLATFORM_COMPATIBILITY.md` — added §4 verification status and §4a device/browser test matrix.
- `DECISIONS.md` — added D13 (encryption key management), D14 (capability test matrix), updated D12 (configurable archive), added pending approvals 7–8.
- `LOCALIZATION.md` — added §4.1 completeness/consistency note (fa, ky, RTL, detection, extensibility).
- `TASKS.md` — recorded the review revision; current work = awaiting approval.
- `PROJECT_MASTER.md` — updated the Recording requirement row (both-participant capture, key management, configurable archive, failure handling).

## [Phase 1] — Planning & Documentation (initial)

### Added
- `PROJECT_MASTER.md` — product vision, scope, functional requirements, user flows, platform requirements, core decisions.
- `ARCHITECTURE.md` — system architecture, technology stack, module boundaries, data flows, infrastructure, scaling, web-first strategy, iOS recording reality.
- `DECISIONS.md` — decisions, alternatives considered, pending approvals.
- `DEVELOPMENT_RULES.md` — coding standards, testing, security, git rules.
- `TASKS.md` — completed/current/pending work + roadmap.
- `API_CONTRACTS.md` — versioned API contract conventions.
- `LOCALIZATION.md` — i18n architecture + supported languages.
- `SECURITY.md` — security design.
- `DATA_RETENTION.md` — retention policies.
- `MODERATION_POLICY.md` — violation categories + punishment ladder.
- `DEPLOYMENT.md` — hosting, free tiers, upgrade paths.
- `TESTING.md` — testing strategy.
- `PLATFORM_COMPATIBILITY.md` — browser/PWA/native capability matrix.
- `PWA_ARCHITECTURE.md` — PWA design.
- `AGENTS.md` — project notes for future sessions.

### Environment findings (recorded)
- Alpine Linux in proot, `android_arm64`, root user.
- Node v22; npm with `--no-audit --no-fund`.
- Shell: busybox `ash`, non-interactive only.
- Network bind must be `127.0.0.1`.
- Terminal was **not initialized** during phase-1 inspection (transient); network `read_url` blocked by security policy.
- Project root `/workspace`; no app code yet.
