# TASKS

> Completed work, current work, pending work, and next implementation steps.

---

## ✅ Completed (Phase 1 — planning only)
- [x] Inspected Polydev environment (Alpine/proot, android_arm64, Node 22, busybox shell, network bind 127.0.0.1, terminal currently not initialized).
- [x] Feasibility analysis of major requirements (video, recording, encrypted browser storage, iOS Safari/PWA limits, native-wrapper options).
- [x] Architecture proposal (ARCHITECTURE.md).
- [x] Technology & service evaluation incl. free tiers (DECISIONS.md, DEPLOYMENT.md).
- [x] Platform compatibility analysis (PLATFORM_COMPATIBILITY.md).
- [x] Security & data-flow design (SECURITY.md, ARCHITECTURE.md).
- [x] Implementation roadmap drafted (below).
- [x] Permanent documentation created.
- [x] Architecture review revision: full recording spec (lifecycle, both participants, local+remote streams, encryption, recovery, errors), AES-GCM key lifecycle, rolling-archive semantics (configurable limit, failed/incomplete/quota handling), detailed report workflow, location/matching filters, moderation + AI admin assistant, and a device/browser capability test matrix (ARCHITECTURE.md, SECURITY.md, DATA_RETENTION.md, MODERATION_POLICY.md, PLATFORM_COMPATIBILITY.md, DECISIONS.md, LOCALIZATION.md).
- [x] Key-management & recording-composition resolution (Phase 1.2): per-platform KEK strategy in SECURITY.md §5.1 (passphrase-derived PBKDF2 for web; Keystore/Keychain for future native wrappers; user-controlled encrypted backup; honest non-guaranteed recovery), and exact two-party composition pipeline + pre-archive verification in ARCHITECTURE.md §6.1/6.6.
- [x] Encrypted backup & recovery workflow (Phase 1.3): requirement + user flow + core decision #12 in PROJECT_MASTER.md; §5.2 in SECURITY.md; §6.6/6.7 in ARCHITECTURE.md.

## ✅ Phase 2 — Stage 1: Infrastructure & skeleton
- [x] User approved architecture + roadmap; Phase 2 authorized (stage 1 only).
- [x] Environment re-checked (terminal still not initialized; npm/build/test blocked).
- [x] Monorepo root: `package.json` (npm workspaces), `.gitignore`, `.env.example`, `docker-compose.yml` (PostgreSQL + Redis), `README.md`.
- [x] Web app skeleton (`apps/web`): Next.js 15 + React 19 + TS, `next.config.ts`, `tsconfig.json`, `src/app/layout.tsx`, `src/app/page.tsx`, `src/app/globals.css`, PWA `manifest.webmanifest`, `.env.example`.
- [x] API skeleton (`apps/api`): NestJS + TS, `nest-cli.json`, `tsconfig*.json`, `src/main.ts` (prefix `/api/v1`, validation, CORS), `src/app.module.ts` (Config + TypeORM + 10 domain modules), module skeletons for auth/users/matching/calls/reporting/moderation/ai-gateway/admin/i18n/health, `test/jest-e2e.json`, `health.controller.spec.ts`, `.env.example`.
- [x] Stage 1.1 review fixes: CORS from `CORS_ORIGINS` env (no hardcoded host); TypeORM `synchronize` never in production (opt-in `TYPEORM_SYNCHRONIZE`); env examples updated.
- [x] Stage 1.2: CI workflow `.github/workflows/ci.yml` (Node 22, install → typecheck web/api → build web/api → test api) prepared for GitHub Actions; awaiting user commit/push. `package-lock.json` not generated (terminal/network unavailable) — workflow uses `npm install` until lockfile exists.

## 🔄 Current work
- **Stage 1 skeleton written but NOT verified** — terminal is not initialized, so `npm install`, build, and tests could not be run. Verification is pending terminal availability.

## ⏳ Pending (after stage 1 approval)
- [ ] Verify skeleton: install deps, build web+api, run tests (health spec), start dev servers.
- [ ] Finalize provider selections (PostgreSQL, Redis, LiveKit, storage, hosting, AI).
- [ ] Implement Auth module (Google OAuth + password + sessions).
- [ ] Implement i18n system + RTL + auto language detection.
- [ ] Implement User/Profile module.
- [ ] Implement Location module.
- [ ] Implement Matchmaking module (Redis queue).
- [ ] Implement Signaling + LiveKit integration (video calls).
- [ ] Implement local recording capability adapter + encryption + archive.
- [ ] Implement Reporting + Evidence module.
- [ ] Implement AI gateway + Moderation module.
- [ ] Implement Admin panel + AI assistant.
- [ ] PWA setup + install support.
- [ ] Testing, security review, deployment.

## 🗺️ Implementation roadmap (high-level phases)
1. **Phase A — Foundations:** monorepo, auth, i18n, users, base UI, deployment skeleton.
2. **Phase B — Core video:** matchmaking, signaling, LiveKit calls, camera/mic controls.
3. **Phase C — Safety:** local recording + encryption, reporting, evidence, moderation, admin.
4. **Phase D — Polish/scale:** PWA, monitoring, rate limiting, cost controls, analytics, native-wrapper evaluation.
