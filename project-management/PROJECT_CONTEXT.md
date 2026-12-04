# PROJECT_CONTEXT.md

> **Purpose of this file.** A persistent handoff for a stateless agent with no conversation history. Read this first, in full, before touching anything. Everything needed to continue work is here or linked from here.

**Location:** `project-management/PROJECT_CONTEXT.md`
**Last updated:** 2026-12-04
**Updated by:** Verification pass over `FINAL_COMPREHENSIVE_AUDIT.txt`, plus a follow-up pass closing three open verification gaps

---

## 1. Project purpose

A production-quality, multiplatform **random one-to-one video chat** platform, conceptually similar to MiniChat. Web-first: a single responsive Next.js PWA backed by one NestJS modular monolith, with future delivery via Capacitor (native mobile) and Tauri/Electron (desktop) reusing the same codebase.

**Scope as stated in `PROJECT_MASTER.md` §2:** user accounts (Google OAuth plus username/password), multilingual UI with automatic language detection including RTL, location-based matching (country → region → city), random WebRTC video chat, automatic local encrypted recording with a rolling archive of 10, user reporting with encrypted evidence retrieval, AI-assisted moderation, and an admin panel with an AI assistant.

---

## 2. Stack

| Layer | Technology | Status |
| --- | --- | --- |
| Frontend | Next.js 15, React 19, TypeScript, PWA | Skeleton only |
| Backend | NestJS 10, TypeScript, modular monolith | Auth + users implemented; all other modules empty |
| Database | PostgreSQL 16, TypeORM migrations | One migration, six tables |
| Cache/queue | Redis via `ioredis` | Dependency declared, **no client wired anywhere** |
| Media | WebRTC via LiveKit | Env variables only, no code |
| Object storage | S3-compatible | Env variables only, no code |
| AI | Provider-independent gateway | Empty module |
| CI | GitHub Actions, Node 22 | Runs on `main` only |
| Local dev | docker-compose (PostgreSQL 16 + Redis 7) | Present |

**Development environment (from `AGENTS.md`):** Alpine Linux in proot, `android_arm64`, root, `apk` only. Node 22, npm with `--no-audit --no-fund`. Busybox `ash`, non-interactive. **Network binds must be `127.0.0.1`, never `0.0.0.0`.** This constraint is why `main.ts` hardcodes the local host and why argon2 was rejected in favour of scrypt.

---

## 3. Canonical branch and verified commit

| Item | Value |
| --- | --- |
| Repository | `mazarqabr-cloud/4` |
| **Canonical branch** | **`fix/audit-issues`** |
| **Verified baseline commit** | **`b7b935582c6ef2ce75592d9d8633feaef88ab2b2`** |
| Baseline commit message | `docs: changelog for audit fixes` (2026-12-03T04:38:37Z) |
| Comparison branch | `main`, HEAD `66e41a942d8b08d773941a619e4c2617a9519741` |
| Branch protection | None on either branch |
| Pull requests | Zero, ever |

**Note:** the audit findings in `VERIFIED_AUDIT_REPORT.md` were verified against `b7b9355`. The branch head advances when `project-management/` documents are committed; those commits touch documentation only and do not invalidate any finding. If application files change, re-verify before relying on the findings.

### 3.1 CRITICAL: the two branches have diverged in a dangerous way

`main` **does not contain the audited security code**, despite commit `b404b459` being titled "fix: merge audited auth, database, security and PWA foundation". Missing from `main`: the entire `apps/api/src/common/` tree (guards, CSRF middleware, password service), the auth controller and service, env validation, helmet, cookie-parser, the service worker, and roughly 3KB of the migration. `main` additionally still carries `tmp/`.

Conversely, `FINAL_COMPREHENSIVE_AUDIT.txt` exists **only on `main`** and not on the branch it audits.

All four green CI runs executed on `main`, that is, on the tree **without** the security layer. **Do not treat the green CI badge as evidence that the canonical code works.**

**Do not reconcile these branches without explicit user approval.** It is a release-line decision, not a cleanup task.

A third branch named `project-management` also exists, created from `main` at `66e41a94`. It was an artefact of a workspace-setup attempt and is **not** the location of the project-management documents. The documents live in the `project-management/` **directory on `fix/audit-issues`**. That stray branch can be deleted once the user authorises it.

---

## 4. Source-of-truth hierarchy

When documents disagree, resolve in this order. Higher entries win.

1. **Actual source code** at the canonical commit. Always wins over any document.
2. **`project-management/VERIFIED_AUDIT_REPORT.md`** — the verified state of findings, with corrections to the original audit.
3. **`project-management/REMEDIATION_ROADMAP.md`** — what to do next and in what order.
4. **`PROJECT_MASTER.md`** — product vision, scope and requirements. *Its status line is stale (DOC-01); its scope section is still authoritative.*
5. **`DECISIONS.md`** — architectural decisions. *D2 and D3 statuses are stale (DOC-05); the decisions themselves are in force. Where `PROJECT_AUDIT_REPORT.md` describes different decision numbering, `DECISIONS.md` wins.*
6. **Domain documents**: `ARCHITECTURE.md`, `SECURITY.md`, `API_CONTRACTS.md`, `LOCALIZATION.md`, `DATA_RETENTION.md`, `MODERATION_POLICY.md`, `PLATFORM_COMPATIBILITY.md`, `PWA_ARCHITECTURE.md`, `DEPLOYMENT.md`, `TESTING.md`, `DEVELOPMENT_RULES.md`.
7. **`docs/database/STAGE_3_1_1_FINAL_DESIGN.md`** — the database contract. *Written in Persian, title corrupted, and missing the `role` column that the migration actually ships (NEW-06).*
8. **`FINAL_COMPREHENSIVE_AUDIT.txt`** (on `main` only) — the original audit. Superseded by `VERIFIED_AUDIT_REPORT.md` where they differ.
9. **`CHANGELOG.md`**, **`TASKS.md`** — historical record. Both partly stale.
10. **`PROJECT_AUDIT_REPORT.md`** — **DO NOT RELY ON THIS FILE.** Verified to contradict the implementation on nearly every substantive point (DOC-03). It asserts there are no entities, no migrations, no service worker, no guards and no rate limiting; all five claims are false on the canonical branch. It also cites a CI commit (`a50b3a2`) that appears in no recorded workflow run.
11. **`AGENTS.md`** — environment notes and standing cautions. Short and still accurate.

---

## 5. Current implementation status

### 5.1 Implemented and working (static assessment; never runtime-verified)

**Authentication** (`apps/api/src/modules/auth/`): register, login, refresh rotation, logout. Refresh tokens stored as SHA-256 only. Token families with rotation, reuse detection and committed family-wide revocation. Pessimistic locking in order User → Family → Token during rotation. Refresh token in an HttpOnly cookie scoped to `/api/v1/auth`.

**Users** (`apps/api/src/modules/users/`): `createWithPassword`, `verifyPassword`, `getProfile`, `findById`, `findByUsername`, and exactly one route, `GET /api/v1/users/me`.

**Security layer** (`apps/api/src/common/`): global `JwtAuthGuard` (deny by default, `@Public()` to opt out), `RolesGuard`, `CsrfOriginMiddleware` (Origin exact match, Referer prefix match — the prefix match is defect SEC-01), scrypt `PasswordService` (N=65536, r=8, p=1).

**Configuration**: `env.validation.ts` enforcing a mandatory `JWT_SECRET` of at least 32 characters with a placeholder blocklist. Throttling at 100/min global and 5/min on register and login. Helmet on the API, security headers in `next.config.ts`.

**Database**: one migration creating `user`, `user_credential`, `oauth_account`, `refresh_token_family`, `refresh_token`, `purge_audit`. `synchronize` disabled in production, `migrationsRun: false`. Database-level CHECK constraints verified present for `role` (`ck_user_role`), `status` (`ck_user_status`), username pairing, format and normalization sync, credential type, OAuth provider, purge action, and token self-replacement.

**PWA**: manifest, `sw.js` that never caches `/api/` or cross-origin, `offline.html`, registration component.

**Health**: `GET /api/v1/health` liveness only.

### 5.2 Not implemented — empty `@Module({})` skeletons

`matching`, `calls`, `reporting`, `moderation`, `admin`, `ai-gateway`, `i18n`.

### 5.3 Not implemented — frontend

`apps/web/src/` contains only `app/layout.tsx`, `app/page.tsx`, `app/sw-register.tsx`, `app/globals.css` and `lib/i18n.ts`. The home page is a placeholder saying the product UI is built in later phases. There is no registration, login, profile, lobby, matching, call, report, settings or admin UI.

### 5.4 Not implemented — cross-cutting

Google OAuth, account deletion lifecycle, refresh-token cleanup, data-retention jobs, global exception filter, location services, recording, evidence encryption, encrypted backup/restore, monitoring, structured logging, distributed rate limiting, readiness probes.

---

## 6. Known problems (summary; full detail in `project-management/VERIFIED_AUDIT_REPORT.md`)

63 original findings re-verified: 55 CONFIRMED, 3 PARTIALLY CONFIRMED, 2 CONDITIONAL, 3 duplicates. Six new findings added (NEW-01 to NEW-06).

**Highest severity, ordered by what blocks what:**

| ID | Problem | Why it matters here |
| --- | --- | --- |
| NEW-01 | `main` lacks the audited security code; all green CI ran against it | Any "it passes CI" claim is false for the canonical code |
| CI-03 | No CI run has ever executed against `b7b9355` | The canonical baseline has never been proven to build |
| SEC-05 | Role read from JWT only, never the database | Demoted admin keeps privileges for the full token lifetime |
| ARCH-01 | Evidence encryption model is self-contradictory | Blocks recording, reporting and moderation simultaneously |
| SEC-01 | Referer validated with `referer.startsWith(a)`, not a parsed origin | CSRF bypass via `allowed.example.evil.test` |
| SEC-07 | Registration existence check outside the transaction, no 23505 handling | Concurrent duplicate registration returns a 500 |
| SEC-03 | scrypt `maxmem` derived from the stored hash, unbounded | Tampered hash forces arbitrary memory allocation |
| TEST-01 | `rotate()` has zero test coverage | The most security-critical path is untested |
| FEAT-03 | i18n is three helper exports | Automatic detection, manual selection, catalogs and `ky` all absent |
| FEAT-01 | `geolocation=()` in Permissions-Policy | Blocks the location-based matching requirement outright |
| DOC-03 | `PROJECT_AUDIT_REPORT.md` claims nothing is implemented | A fresh agent trusting it would rebuild existing work |

**Corrections applied to the original audit:**

| Finding | Correction |
| --- | --- |
| SEC-05 | Raised MEDIUM → HIGH |
| SEC-02 | Lowered MEDIUM → LOW-MEDIUM and re-described (logout takes no explicit locks) |
| SEC-06 | Lowered to LOW (5/min throttling makes a timing attack impractical) |
| SEC-09 | Merged into SEC-05 |
| DB-01 | Merged into SEC-07 |
| DB-03, DB-04, DB-05 | Duplicates of SEC-04, AUTH-03, TEST-01 |
| CI-03 | Evidence updated from two CI runs to four |
| DOC-03 | Raised to MEDIUM-HIGH after direct reading |

**Correction applied to this verification's own earlier output:** NEW-06 was first recorded as MEDIUM with a conditional warning that `role` might be unconstrained. Direct reading of the migration shows `ck_user_role CHECK ("role" IN ('user','admin'))` exists. NEW-06 is now LOW-MEDIUM and is documentation drift only. An earlier draft of the first report also stated 56 findings; the correct count is 63.

---

## 7. Requirements that must not be lost

### 7.1 Language requirements (standing, non-negotiable)

- **Automatic device-language detection** via `navigator.languages` / `navigator.language`.
- **English (`en`) fallback** for any unsupported or undetectable locale, and for individual missing translation keys.
- **Manual language selection always available**, taking priority over auto-detection, persisted across sessions, reversible back to automatic.
- **Extensible locales**: adding a language is a catalog file plus a registry entry, with no change to core logic.
- **Persian `fa`** and **Kyrgyz `ky`** must both be supported. `fa` is RTL; `ky` is LTR.
- Current state: none of the above is implemented. `fa` appears in an RTL set with no catalog; `ky` appears in no code at all.
- Open inconsistency (NEW-03): `LOCALIZATION.md` says `iw` for Hebrew, `i18n.ts` says `he`. Pick one, accept the other as an input alias.

### 7.2 Communication requirement

**All human-readable communication, reports, progress updates and documentation in English only.** This does not restrict programming languages, identifiers, filenames or the project's own localization catalogs. Two existing documents violate this: `docs/database/STAGE_3_1_1_FINAL_DESIGN.md` and `PROJECT_AUDIT_REPORT.md` (NEW-05).

### 7.3 Honesty requirement

**Never claim a test or command succeeded unless it was actually executed.** This is also written into `DEVELOPMENT_RULES.md` §4 and `TESTING.md` §1. In every report, clearly separate verified facts, assumptions, conditional risks and unknowns. The same applies to files: never report a file as created unless it was actually written.

### 7.4 Development rules (from `DEVELOPMENT_RULES.md`)

Inspect before modifying. Never delete or overwrite working code without approval. Never remove a feature to make another easier. Small, isolated, reversible changes. No hardcoded user-facing text, always i18n keys. No secrets in source or logs. TypeScript strict mode both sides. Never edit files via shell (`sed`, `cat >`).

### 7.5 Project-management workspace rules

Defined in `project-management/README.md` §3 and §4. In short: this directory is the default home for audits, plans, reviews and handoff notes; read it before starting; save results into it without asking again; documentation work here is pre-authorized, while application changes and all Git operations are not.

---

## 8. Decisions already made

| ID | Decision | Status |
| --- | --- | --- |
| D1 | Web-first, single codebase; native delivery reuses it | Decided |
| D2 | Next.js + React + TypeScript frontend | Shipped, but `DECISIONS.md` still says "Proposed" (DOC-05) |
| D3 | NestJS modular monolith backend | Shipped, but `DECISIONS.md` still says "Proposed" (DOC-05) |
| — | scrypt instead of argon2id for password hashing | Implemented; reason is the Alpine/proot arm64 build constraint; **no ADR records it** and `SECURITY.md` still says argon2id (DOC-04) |
| — | `gen_random_uuid()` instead of a UUID extension | Implemented; keeps managed-host compatibility |
| — | Service worker never caches `/api/` or cross-origin | Implemented; correct privacy decision; `PWA_ARCHITECTURE.md` disagrees and the document is wrong (PWA-01) |
| — | `project-management/` is the permanent workspace for non-code project work | Decided 2026-12-04; rules in `project-management/README.md` |

---

## 9. Constraints

- Development happens in Alpine/proot on `android_arm64`. Native addons that need compilation generally cannot be built. This already forced the scrypt decision.
- Local servers must bind `127.0.0.1`. Container deployment needs `HOST=0.0.0.0`, which is not yet in the env contract (CFG-03).
- No `package-lock.json` exists and the CHANGELOG records that it could not be generated in that environment. Dependency resolution is not reproducible (CI-01).
- Free-tier hosting is the intended deployment path (`DEPLOYMENT.md`), which is what makes SEC-08 (cross-site cookies) a live risk rather than a theoretical one.
- An agent working through a hosted Git API has no working tree: every file write is a commit. Such writes require explicit authorization and must be limited to the files named in the task.

---

## 10. Unresolved questions requiring user decision

These four block Phase 1. An agent must not decide them alone.

1. **Branch reconciliation (NEW-01).** Is `main` or `fix/audit-issues` the release line, and how are they reconciled? Everything else depends on knowing which tree is real. The stray `project-management` branch should also be deleted as part of this.
2. **Domain topology (SEC-08).** Same-site (frontend and API under one registrable domain) or cross-site (separate hosts)? Determines cookie `SameSite`, CORS policy and whether an additional CSRF token is needed.
3. **Access-token revocation model (SEC-05, SEC-09).** Token/session version column, Redis revocation list, per-request database status check, or an explicitly accepted 15-minute window? Determines the auth schema and the guard implementation.
4. **Evidence encryption protocol (ARCH-01).** If recording keys never leave the device, how does an authorised moderator view evidence? Key escrow, re-encryption to a moderation public key, or review-time key release? Blocks recording, reporting and moderation together.

Secondary decisions, lower urgency: whether to keep a root `.env` or go per-workspace (CFG-01); coverage threshold targets (TEST-05); whether `iw` or `he` is canonical for Hebrew (NEW-03); account-deletion grace period and purge timing (AUTH-03); whether Google OAuth is in launch scope (AUTH-01).

---

## 11. Reference files

| Purpose | File |
| --- | --- |
| Workspace rules and workflow | `project-management/README.md` |
| Verified findings, evidence, corrections | `project-management/VERIFIED_AUDIT_REPORT.md` |
| Phased remediation plan with acceptance criteria | `project-management/REMEDIATION_ROADMAP.md` |
| This handoff | `project-management/PROJECT_CONTEXT.md` |
| Original audit (on `main` only, superseded where it differs) | `FINAL_COMPREHENSIVE_AUDIT.txt` |
| Product vision and scope | `PROJECT_MASTER.md` |
| Architectural decisions | `DECISIONS.md` |
| Database contract | `docs/database/STAGE_3_1_1_FINAL_DESIGN.md` (Persian) |
| Security design | `SECURITY.md` |
| Language requirements | `LOCALIZATION.md` |
| API contract | `API_CONTRACTS.md` |
| Environment and agent cautions | `AGENTS.md` |
| Coding and git rules | `DEVELOPMENT_RULES.md` |
| Change history | `CHANGELOG.md` |
| Unreliable, do not use as a source | `PROJECT_AUDIT_REPORT.md` |

---

## 12. Exact next-step instructions for a fresh agent

Follow these in order. Do not skip ahead.

**Step 1 — Read the workspace.** Read `project-management/README.md`, then this file, then `VERIFIED_AUDIT_REPORT.md`, then `REMEDIATION_ROADMAP.md`. All four exist on `fix/audit-issues` as of 2026-12-04.

**Step 2 — Re-verify the baseline.** The findings were verified at `b7b935582c6ef2ce75592d9d8633feaef88ab2b2`. Confirm whether any commit since then touched application files; documentation-only commits do not invalidate findings. Check `main` too; it was `66e41a942d8b08d773941a619e4c2617a9519741`.

**Step 3 — Get the four decisions in §10 from the user.** Present the options and trade-offs from `REMEDIATION_ROADMAP.md` Phase 0. Do not start Phase 1 code without them.

**Step 4 — Establish a trustworthy build baseline.** With a real shell and a live PostgreSQL 16:

```bash
npm install
npm run typecheck
npm run build
npm run test:api
npm run migration:run --workspace @chat/api
npm run migration:revert --workspace @chat/api
npm run migration:run --workspace @chat/api
```

Record the **actual output verbatim**, including failures. As of this writing **none of these has ever been executed against the canonical commit**, so the baseline is unproven. The script names above are taken from the README and package files as read; confirm them against `package.json` before running. Lint is expected to be unrunnable because no ESLint configuration exists (CI-04).

**Step 5 — Execute `REMEDIATION_ROADMAP.md` Phase 0, then Phase 1.** Phase 0 is decisions, CI and tooling; without it no later fix can be proven. Do not reorder phases; the dependencies are real. Implementation work requires explicit task authorization each time.

**Step 6 — Keep documents in sync.** Any finding you close must be updated in `VERIFIED_AUDIT_REPORT.md`, `REMEDIATION_ROADMAP.md` and §6 of this file in the same change, with the evidence that closed it.

**Standing prohibitions for audit and documentation tasks:** do not modify application code, configuration, dependencies, migrations or tests; do not commit, push, merge, rebase, reset, switch branches, delete branches, deploy or change remote settings without explicit authorization; preserve existing user changes.

---

## 13. Session log

| Date | Session | Outcome |
| --- | --- | --- |
| 2026-12-04 | Audit verification, pass 1 | All 63 original findings re-verified by static reading; 6 new findings recorded; three documents drafted. No commands run, no files written. |
| 2026-12-04 | Gap closure | Three open gaps closed by direct file reads: SEC-01 confirmed verbatim, NEW-06 corrected and downgraded, DOC-03 confirmed and raised. `README.md` drafted. No files written. |
| 2026-12-04 | Workspace creation | The four `project-management/` documents written to `fix/audit-issues` under explicit user authorization. Documentation only; no application file touched; no merge, rebase or branch switch. |
