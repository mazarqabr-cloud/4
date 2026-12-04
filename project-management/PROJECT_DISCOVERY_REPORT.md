# PROJECT_DISCOVERY_REPORT.md

**Project:** Random Video Chat (`random-video-chat` monorepo)  
**Repository:** `mazarqabr-cloud/4`  
**Location:** `project-management/PROJECT_DISCOVERY_REPORT.md`  
**Discovery date:** 2026-12-05  
**Phase:** 1 — Repository discovery and onboarding  
**Phase 1B verification date:** 2026-12-05  
**Canonical branch:** `fix/audit-issues`  
**Phase 1B starting HEAD:** `b77f57ed3336910019b5c8b33171682531907e69`  
**Other inspected heads:** `main` @ `66e41a942d8b08d773941a619e4c2617a9519741`; `project-management` @ `66e41a942d8b08d773941a619e4c2617a9519741`  
**Method:** Static, read-only repository inspection followed by documentation-only updates. Evidence came from branch and commit metadata, comparisons, workflow history, directory listings, and direct file reads.  
**Not done:** No clone, dependency install, build, typecheck, lint, test, migration, server start, deployment, archive extraction, or ruleset administration check was executed. Nothing in this report is runtime-verified.

---

## 0. Summary

The repository is an early-stage, web-first random one-to-one video chat platform. It is an npm-workspaces monorepo with a Next.js 15 / React 19 PWA skeleton and a NestJS 10 modular-monolith API backed by PostgreSQL 16.

On the canonical branch, authentication, refresh-token rotation, one user-profile route, a health route, baseline HTTP security, a TypeORM migration, and a service worker are present. Matching, calls, recording, reporting, moderation, administration, AI integration, full localization, and the product UI are not implemented. This is a static assessment only.

Phase 1B re-established `fix/audit-issues` at `b77f57ed3336910019b5c8b33171682531907e69`, completed the repository discovery report, and checked its outstanding evidence gaps. Of U1–U11, four are **CLOSED** (U4, U7, U10, U11), three are **PARTLY CLOSED** (U2, U3, U9), and four remain **OPEN** (U1, U5, U6, U8). The unresolved items are retained without overstating verification.

The central branch risk remains unchanged: `main` and `fix/audit-issues` are diverged siblings. The canonical branch is 18 commits ahead and 3 behind `main` at the Phase 1B starting snapshot, with 3,540 additions and 633 deletions in `main...fix/audit-issues`. All four recorded green CI runs executed on `main`, not on the canonical branch.

---

## 1. Discovery scope and evidence rules

### 1.1 Included

- Repository and branch inventory.
- Commit history and branch comparison.
- Monorepo structure, scripts, framework versions, modules, entities, migration, middleware, guards, and frontend skeleton.
- CI workflow and recorded workflow-run history.
- Root, API, and web environment templates.
- Project-management and root design-document inventory.
- Temporary review-package files on `main`, checked without exposing secret values.
- Outstanding Phase 1B verification gaps U1–U11.

### 1.2 Excluded or not completed

- Runtime execution of any application or database command.
- Full extraction and entry listing of `STAGE_3_1_1_REVIEW_PACKAGE.zip`.
- Repository or organisation ruleset verification requiring administrative visibility.
- A complete reread of every root design document.
- Reconciliation of every status row in `VERIFIED_AUDIT_REPORT.md` §4.1.
- Application, configuration, dependency, migration, or test changes.

### 1.3 Evidence classifications

- **CLOSED:** the stated discovery question was answered directly from repository evidence.
- **PARTLY CLOSED:** useful evidence was obtained, but at least one specified check remains incomplete.
- **OPEN:** the necessary evidence was not obtained, or the check requires runtime/admin access or a dedicated verification pass.

Static source inspection is never treated as runtime proof.

---

## 2. Repository and stack

| Layer | Technology | Discovered state |
| --- | --- | --- |
| Workspace | npm workspaces | Root scripts coordinate `apps/api` and `apps/web`; no lockfile |
| Frontend | Next.js 15, React 19, TypeScript | PWA skeleton; no product flows or API client |
| Backend | NestJS 10, TypeScript | Auth, users, and health implemented; seven feature modules are empty |
| Database | PostgreSQL 16, TypeORM | One migration defining six tables |
| Cache/queue | Redis 7, `ioredis` | Declared and in Docker Compose; no wired client found |
| Media | LiveKit | Environment placeholders only |
| Object storage | S3-compatible | Environment placeholders only |
| AI | Provider-independent intent | Empty module; provider env placeholders |
| CI | GitHub Actions, Node 22 | Four green runs on `main`; none on canonical branch |
| Local services | Docker Compose | PostgreSQL 16 and Redis 7 |

### 2.1 Workspace commands discovered

The root and workspace package files expose development, build, typecheck, test, lint, and migration scripts. These script declarations were read, but no script was executed in Phase 1B.

The API lint script is `eslint "src/**/*.ts" "test/**/*.ts"`; the web lint script is `next lint`. No ESLint configuration exists at the root, `apps/api`, or `apps/web`, so the lint setup cannot run as currently configured. This is recorded under U7 and existing finding CI-04.

---

## 3. Architecture and implementation map

### 3.1 API request path

The implemented request path is:

1. Nest/Express application bootstrap in `apps/api/src/main.ts`.
2. Helmet, cookie parsing, CORS, global validation, and `/api/v1` prefix.
3. CSRF Origin/Referer middleware.
4. Global throttling, JWT, and role guards.
5. Auth, users, or health controllers.
6. TypeORM entities and PostgreSQL for auth/user operations.

`HOST` is read directly from `process.env` with a `127.0.0.1` default. This remains outside the validated configuration contract.

### 3.2 API modules

| Module | Status | Evidence |
| --- | --- | --- |
| `auth` | Implemented, static-only assessment | Register, login, refresh rotation, logout, token-family reuse detection |
| `users` | Partial product surface | User creation/password verification/profile service; `GET /users/me` |
| `health` | Implemented | Health controller and unit test |
| `matching` | Empty skeleton | `@Module({})` only |
| `calls` | Empty skeleton | `@Module({})` only |
| `reporting` | Empty skeleton | `@Module({})` only |
| `moderation` | Empty skeleton | `@Module({})` only |
| `admin` | Empty skeleton | `@Module({})` only |
| `ai-gateway` | Empty skeleton | `@Module({})` only |
| `i18n` | Empty skeleton | `@Module({})` only |

### 3.3 Database

The migration `apps/api/src/database/migrations/1764700000000-CreateUserSystem.ts` declares six tables:

1. `user`
2. `user_credential`
3. `oauth_account`
4. `refresh_token_family`
5. `refresh_token`
6. `purge_audit`

The entities directory contains `user.entity.ts`, `user-credential.entity.ts`, and `oauth-account.entity.ts`; auth contains refresh-token and refresh-token-family entities. No `purge_audit` entity exists.

A design/migration drift was reverified:

- `docs/database/STAGE_3_1_1_FINAL_DESIGN.md` describes “five tables”.
- The migration header and SQL define six tables, including `purge_audit`, while claiming to match that design document.
- The design document's `user` table definition omits `role`.
- The migration's `user` table includes `role` and a role constraint. This preserves the existing NEW-06 conclusion: the remaining issue is documentation drift, not an unconstrained database role.

TypeORM configuration is duplicated between runtime configuration and `data-source.ts`, with synchronization dependent on manual consistency.

### 3.4 Frontend

The frontend is a skeleton. It contains a root layout, placeholder page, base CSS, service-worker registration, service worker, offline page, manifest, and minimal locale helpers. No registration, login, profile, lobby, matching, call, report, settings, or admin UI exists. No frontend API client or implemented call to the backend was found.

`apps/web/src/lib/i18n.ts` reads `NEXT_PUBLIC_DEFAULT_LOCALE`; the canonical root and web environment templates do not document that variable.

### 3.5 Feature status

| Feature | Status | Evidence |
| --- | --- | --- |
| Username/password registration and login | Implemented, static-only | Auth controller/service, users service, DTOs |
| Refresh-token rotation and reuse detection | Implemented, static-only | Auth service, token entities, migration |
| Current-user profile | Implemented, static-only | `GET /users/me` |
| Baseline API security | Partial | Guards, throttling, Helmet, CSRF middleware; known audit defects remain |
| PWA shell/offline support | Partial | Manifest, service worker, registration, offline page |
| Profile editing and avatars | Skeleton | Columns exist; no routes/storage code |
| Account deletion lifecycle | Skeleton | Columns and `purge_audit`; no lifecycle service |
| Suspension/ban enforcement | Not closed by Phase 1B | See U6; dedicated verification remains required |
| Full localization | Partial skeleton | Locale direction/default helper only; no catalogs/detection/switcher |
| Location matching | Planned | Empty module; current Permissions-Policy blocks geolocation |
| Random matchmaking | Planned | Empty module; Redis unused |
| WebRTC calls | Planned | Empty module; no LiveKit SDK |
| Local encrypted recording | Planned | Documents only |
| Reporting/evidence | Planned | Empty module; no S3 implementation |
| Moderation/appeals | Planned | Empty module |
| Admin/AI assistant | Planned | Empty modules; no UI |

---

## 4. Branch inventory and comparison

### 4.1 Phase 1B starting snapshot

| Branch | HEAD | Reachable commits | Commits unique versus the shared history | Protected flag |
| --- | --- | ---: | ---: | --- |
| `fix/audit-issues` | `b77f57ed3336910019b5c8b33171682531907e69` | 19 | 18 | `false` |
| `main` | `66e41a942d8b08d773941a619e4c2617a9519741` | 4 | 3 | `false` |
| `project-management` | `66e41a942d8b08d773941a619e4c2617a9519741` | 4 | 3 | `false` |

The `protected: false` branch-listing field is not a full ruleset check. U5 therefore remains OPEN.

### 4.2 Divergence

At the starting snapshot, GitHub's comparison reported `fix/audit-issues` as **18 ahead and 3 behind** `main`, with **3,540 additions and 633 deletions**. This closes U10.

The canonical branch decision remains unchanged: `fix/audit-issues` is the working branch because it contains the audited auth/security/database/PWA implementation and all permanent project-management documents. `main` lacks material canonical security code even though its history contains a commit message suggesting a merge. Branch reconciliation remains decision D-A and is not performed by this documentation task.

### 4.3 Commit-history summary

The canonical branch contains the shared initial commit, Stage 3.1 implementation and audit-fix commits, temporary-package cleanup commits, four original project-management document commits, the reconciliation commit `50cde376507c0e5d8a83401d0516b839eb33efd3`, and the discovery-report commit `b77f57ed3336910019b5c8b33171682531907e69`.

The Phase 1B starting HEAD commit is:

- `b77f57ed3336910019b5c8b33171682531907e69`
- Message: `docs: add Phase 1 project discovery report`
- Changed file: `project-management/PROJECT_DISCOVERY_REPORT.md`

No application file changed after the verified audit baseline; subsequent canonical commits through the Phase 1B starting point were documentation-only.

---

## 5. CI and workflow evidence

### 5.1 Workflow on `main`

The `main` version of `.github/workflows/ci.yml`:

- Triggers on pushes to `main` and pull requests.
- Uses Node 22.
- Runs `npm install`, web and API typechecks, both builds, and API tests.
- Has no PostgreSQL service.
- Does not set `DATABASE_URL`, `JWT_SECRET`, or general runtime environment needed to prove database-backed application behavior.
- Typechecks the API with `npx tsc --noEmit -p apps/api/tsconfig.json`.

Accordingly, green `main` runs do not prove that migrations or canonical database-backed auth flows work.

### 5.2 Recorded Actions history

Exactly four workflow runs were found, all completed successfully and all on `main`:

| Run | Commit | Date | Duration |
| --- | --- | --- | --- |
| CI #1 | `662e2b2` | 2026-12-01 | 1m 12s |
| CI #2 | `b404b45` | 2026-12-03 | 1m 07s |
| CI #3 | `b91a7ae` | 2026-12-03 | 1m 02s |
| CI #4 | `66e41a9` | 2026-12-03 | 1m 06s |

No workflow run was found for `fix/audit-issues`. This closes U11 and preserves existing finding CI-03.

---

## 6. Environment-template findings

### 6.1 `main` root template

The `main` root `.env.example` documents keys that are absent from the canonical root template, including:

- `HOST`
- `GOOGLE_REDIRECT_URI`
- `AI_MODEL`
- `AI_FALLBACK_PROVIDER`
- `AI_FALLBACK_MODEL`
- `AI_BASE_URL`
- `GOOGLE_AI_API_KEY`
- `NEXT_PUBLIC_DEFAULT_LOCALE`

`REFRESH_TOKEN_TTL_DAYS` is present on both branches.

### 6.2 Canonical drift

On `fix/audit-issues`:

- `apps/api/src/main.ts` reads `HOST`.
- `apps/web/src/lib/i18n.ts` reads `NEXT_PUBLIC_DEFAULT_LOCALE`.
- Neither key appears in the canonical root `.env.example`.
- `HOST` is also absent from `apps/api/.env.example`.
- `NEXT_PUBLIC_DEFAULT_LOCALE` is absent from `apps/web/.env.example`.

This sharpens existing findings CFG-01 and CFG-03 and open decision D-E. It does not choose an environment-file strategy.

### 6.3 `CHANGELOG.md`

Both branch versions were read during the continuation. They differ substantially: `main` records Phase 2 skeleton/CI work, while the canonical branch records Stage 3.1 audit fixes and auth/database work. A line-by-line reconciliation against code and all historical claims was not performed. U9 remains PARTLY CLOSED.

---

## 7. Temporary review package and archive

### 7.1 `tmp/` on `main`

The following entries were reverified on `main`:

- `tmp/create_zip.js`
- `tmp/make_zip.js`
- `tmp/make_proper_zip.js`
- `tmp/review_package/.env.example`
- `tmp/review_package/MANIFEST.txt`
- `tmp/review_package_env/.env.example`

Both environment examples use literal redaction placeholders such as `REDACTED` and `REDIS_URL_REDACTED` for secret-bearing values. No real secret was found in those inspected files. This closes U4 for the identified temporary review-package contents.

### 7.2 Manifest evidence

`tmp/review_package/MANIFEST.txt` describes a “Stage 3.1.1 Pre-Implementation Evidence Export”. It lists selected design documents, API source/configuration files, Docker Compose, and a redacted `.env.example`, with SHA-256 values for included files. It also records that `apps/api/src/database` was missing at package-generation time.

This manifest is strong evidence about the intended archive source, but it is not an archive-entry listing.

### 7.3 Root ZIP

`STAGE_3_1_1_REVIEW_PACKAGE.zip` is present at the root and is 18,980 bytes. The archive itself was not downloaded and listed with an archive tool. Its actual entries and byte-for-byte relationship to the manifest remain unverified. U3 is therefore only PARTLY CLOSED.

---

## 8. Documentation inventory and authority

| Document | Role | Discovery status |
| --- | --- | --- |
| `project-management/PROJECT_CONTEXT.md` | Persistent handoff and current state | Updated with Phase 1B session |
| `project-management/PROJECT_DISCOVERY_REPORT.md` | Repository discovery and U1–U11 evidence | Updated in place by Phase 1B |
| `project-management/VERIFIED_AUDIT_REPORT.md` | Authoritative finding register | Findings retained; executive-summary count drift remains U2 |
| `project-management/REMEDIATION_ROADMAP.md` | Dependency-ordered remediation plan | Not changed by Phase 1B |
| `PROJECT_MASTER.md` | Vision and scope | Scope useful; status line known stale |
| `DECISIONS.md` | Architectural decisions | Decisions apply; statuses partly stale |
| Domain design documents | Intended architecture/security/API/localization/etc. | Design intent, not proof of implementation |
| `docs/database/STAGE_3_1_1_FINAL_DESIGN.md` | Database design | Five/six-table and missing-role drift reverified |
| `FINAL_COMPREHENSIVE_AUDIT.txt` | Original audit on `main` only | Superseded where verified report differs |
| `PROJECT_AUDIT_REPORT.md` | Earlier audit | Known unreliable; do not use as implementation truth |
| `CHANGELOG.md`, `TASKS.md` | Historical planning | Partly stale and branch-divergent |

Reading order for a fresh session is:

`PROJECT_CONTEXT.md` → `PROJECT_DISCOVERY_REPORT.md` → `VERIFIED_AUDIT_REPORT.md` → `REMEDIATION_ROADMAP.md`

---

## 9. Audit-count reconciliation limitation

`PROJECT_CONTEXT.md` records the reconciled taxonomy as 63 original findings: 58 CONFIRMED, 3 PARTIALLY CONFIRMED, and 2 CONDITIONAL, with five duplicate relationships tracked separately rather than as a status.

However, `VERIFIED_AUDIT_REPORT.md` §1 still states: **55 CONFIRMED, 3 PARTIALLY CONFIRMED, 2 CONDITIONAL, and 3 duplicates**. Its file remained unchanged during Phase 1B. The complete §4.1 register was not manually recounted row by row in this phase.

Therefore U2 is **PARTLY CLOSED**, not closed. The next reconciliation must count every §4.1 row by status and duplicate relationship, then correct the executive summary and any dependent cross-references in one documentation change. This report does not silently choose between conflicting counts.

---

## 10. Preserved discovery findings and risks

These findings from the original discovery remain material:

1. The canonical branch has never been runtime-validated or exercised by CI.
2. `main` and `fix/audit-issues` are dangerously diverged; branch reconciliation requires decision D-A.
3. No `package-lock.json` exists, so dependency resolution is not reproducible.
4. A committed binary review archive remains at the root despite ZIP ignore rules.
5. Environment templates are split and inconsistent; decision D-E remains open.
6. Seven imported feature modules are empty skeletons.
7. Redis is declared and provisioned but unused.
8. Runtime and CLI TypeORM configurations are duplicated.
9. `purge_audit` has no entity or service code.
10. An e2e Jest configuration exists without e2e tests; the web app has no test suite.
11. The API lint script has no ESLint configuration, and the web uses a lint command incompatible with the current setup.
12. The frontend has no implemented product flow or backend integration.
13. Documentation materially overstates parts of implementation status and drifts from the migration and code.

No existing technical or security audit conclusion was reopened or discarded by this discovery update.

---

## 11. Phase 1B verification status: U1–U11

| ID | Status | Finding and evidence | Exact next step |
| --- | --- | --- | --- |
| U1 | **OPEN** | No clone, install, typecheck, build, test, migration, server start, or runtime check was executed. Assessment remains static-only. | In a real working tree with PostgreSQL 16, run the command sequence in `PROJECT_CONTEXT.md` §12 and preserve verbatim output. |
| U2 | **PARTLY CLOSED** | `VERIFIED_AUDIT_REPORT.md` §1 still reports 55 CONFIRMED, 3 PARTIALLY CONFIRMED, 2 CONDITIONAL, and 3 duplicates. `PROJECT_CONTEXT.md` records 58/3/2 with five duplicate relationships. §4.1 rows were not fully recounted. | Count every §4.1 row and duplicate relationship, then reconcile summary and cross-references. |
| U3 | **PARTLY CLOSED** | The 18,980-byte ZIP remains unlisted. `tmp/review_package/MANIFEST.txt` describes its likely source set and a redacted environment template, but the archive's actual entries were not verified. | Download without executing, list entries and hashes with an archive tool, and compare them to the manifest. |
| U4 | **CLOSED** | `main` contains three ZIP scripts, a manifest, and two `.env.example` files in `tmp/`. Secret-bearing values in both templates are literal redaction placeholders; no real secret was found in the inspected temporary files. | No further Phase 1B action; retain history/security review if repository history is later rewritten or published. |
| U5 | **OPEN** | Branch listing reports `protected: false`, but repository/organisation rulesets were not readable with available access. | Check branch protection and rulesets in repository/organisation settings with administrative access. |
| U6 | **OPEN** | Phase 1B originally stopped before complete login/refresh source inspection. A continuation read located explicit `user.status` checks in `login()` and `rotate()`, but this task preserves U6 as open until a dedicated auth verification traces the full behavior and tests active, suspended, banned, pending-deletion, deleted, and soft-deleted users. No runtime behavior was tested. | Perform a focused auth source trace and add/run login and refresh tests for every status before reclassifying. |
| U7 | **CLOSED** | No `.eslintrc*` or `eslint.config.*` exists at root, `apps/api`, or `apps/web`. Lint scripts exist but cannot run as configured. Existing CI-04 stands. | Add a supported lint configuration in a separately authorized implementation task, then run lint. |
| U8 | **OPEN** | The full root design-document set was not reread end to end in Phase 1B. Targeted database-design sections were read only to verify specific drift. | Conduct a dedicated documentation-consistency pass over all root design files. |
| U9 | **PARTLY CLOSED** | `main` CI and `.env.example` were reviewed and compared with canonical evidence. Both `CHANGELOG.md` files were read, but their claims were not fully reconciled line by line. | Compare both changelogs against branch history and source, then record stale claims. |
| U10 | **CLOSED** | `main...fix/audit-issues` at the starting snapshot: 18 ahead, 3 behind, 3,540 additions, 633 deletions. | Re-run only if either branch moves before reconciliation. |
| U11 | **CLOSED** | Four green Actions runs were found, all on `main`: `662e2b2`, `b404b45`, `b91a7ae`, `66e41a9`. None ran on the canonical branch. | Add canonical-branch CI coverage after branch strategy D-A is decided. |

### 11.1 Status totals

| Status | IDs | Count |
| --- | --- | ---: |
| CLOSED | U4, U7, U10, U11 | 4 |
| PARTLY CLOSED | U2, U3, U9 | 3 |
| OPEN | U1, U5, U6, U8 | 4 |

---

## 12. Exact next steps

1. **Close U1 first:** use a real clone and PostgreSQL 16 to install dependencies, typecheck, build, run API tests, and run migration → revert → migration. Preserve exact command output in a dated `project-management/` report. Do not call a step successful unless it actually ran.
2. **Reconcile U2:** count `VERIFIED_AUDIT_REPORT.md` §4.1 and correct its stale executive-summary totals without changing finding conclusions.
3. **Close U3 safely:** list the ZIP entries and hashes without executing its contents or exposing secret values.
4. **Close U5 with admin access:** inspect branch and organisation rulesets.
5. **Close U6 in a dedicated auth pass:** trace and test all account statuses for login and refresh.
6. **Close U8/U9 as documentation work:** complete the root-design and changelog consistency reviews.
7. **Before implementation:** obtain decisions D-A, D-B, D-C, and D-E from `REMEDIATION_ROADMAP.md`; they block Phase 1 code changes.

Phase 1B ends with documentation corrected and evidence limitations explicit. It does not claim that the application builds, tests, migrates, or runs.
