# PROJECT_CONTEXT.md

> **Purpose of this file.** Persistent handoff for a stateless agent. Read it first, in full, before touching the repository. Continue existing work rather than restarting the audit or discovery process.

**Location:** `project-management/PROJECT_CONTEXT.md`  
**Last updated:** 2026-12-05  
**Canonical branch:** `fix/audit-issues`  
**Phase 1B starting HEAD:** `b77f57ed3336910019b5c8b33171682531907e69`  
**Phase 1B documentation commit:** the commit containing this entry, with message `docs: complete Phase 1B discovery verification` and parent `b77f57ed3336910019b5c8b33171682531907e69`; verify its immutable SHA from branch history after creation.  
**Runtime verification:** None. No dependency install, build, typecheck, lint, test, migration, server start, or deployment has been executed against the canonical branch in any recorded session.

---

## 1. Project purpose

A production-quality, multiplatform random one-to-one video chat platform, conceptually similar to MiniChat. It is web-first: a responsive Next.js PWA backed by a NestJS modular monolith, with future native delivery reusing the same codebase.

Scope from `PROJECT_MASTER.md` includes user accounts, Google OAuth and username/password auth, multilingual UI with RTL, location-based matching, random WebRTC video chat, automatic local encrypted recording with a rolling archive, reporting with encrypted evidence, AI-assisted moderation, and an admin panel with an AI assistant.

Most of that scope is not implemented. Current implementation is summarized in §5.

---

## 2. Stack

| Layer | Technology | Current state |
| --- | --- | --- |
| Frontend | Next.js 15, React 19, TypeScript, PWA | Skeleton only |
| Backend | NestJS 10, TypeScript, modular monolith | Auth + users + health; other feature modules empty |
| Database | PostgreSQL 16, TypeORM migrations | One migration, six tables |
| Cache/queue | Redis / `ioredis` | Declared; no client wired |
| Media | WebRTC via LiveKit | Environment placeholders only |
| Object storage | S3-compatible | Environment placeholders only |
| AI | Provider-independent gateway intent | Empty module |
| CI | GitHub Actions, Node 22 | Four green runs on `main`; none on canonical branch |
| Local services | Docker Compose | PostgreSQL 16 + Redis 7 |

Development constraints from `AGENTS.md`: Alpine Linux in proot on `android_arm64`, root, `apk` only, Node 22, BusyBox `ash`, and local server binds defaulting to `127.0.0.1`. Native addons that require compilation are generally unsuitable; this drove the scrypt-over-argon2 decision.

On the canonical branch, `apps/api/src/main.ts` reads `HOST` from `process.env` and defaults to `127.0.0.1`. `HOST` is absent from canonical environment templates and validation, so container binding is undocumented and unvalidated. On `main`, the corresponding code does not have the canonical `HOST` behavior.

---

## 3. Canonical branch, baseline, and Phase 1B snapshot

| Item | Value |
| --- | --- |
| Repository | `mazarqabr-cloud/4` |
| Canonical branch | `fix/audit-issues` |
| Verified audit baseline | `b7b935582c6ef2ce75592d9d8633feaef88ab2b2` |
| Audit baseline message | `docs: changelog for audit fixes` |
| Phase 1B starting HEAD | `b77f57ed3336910019b5c8b33171682531907e69` |
| Starting HEAD message | `docs: add Phase 1 project discovery report` |
| `main` head at verification | `66e41a942d8b08d773941a619e4c2617a9519741` |
| `project-management` branch head | `66e41a942d8b08d773941a619e4c2617a9519741` |
| Relevant branches | Three |
| Pull requests | None found |
| Branch protection | Listing reports `protected: false`; full rulesets not verified (U5 OPEN) |

All canonical commits after the verified audit baseline through the Phase 1B starting HEAD were documentation-only, so they did not invalidate application-source findings.

### 3.1 Critical branch divergence

`main` does not contain the complete audited security implementation despite a commit message implying that it does. It lacks material canonical auth/security/PWA code and still carries `tmp/`. Conversely, `FINAL_COMPREHENSIVE_AUDIT.txt` exists only on `main`.

At the Phase 1B starting snapshot, `fix/audit-issues` was **18 ahead and 3 behind** `main`; the comparison showed **3,540 additions and 633 deletions**. The canonical branch had 19 reachable commits, 18 unique to its side of the shared history. `main` and `project-management` each had four reachable commits, three unique after the shared initial history.

All four green Actions runs were on `main`: `662e2b2`, `b404b45`, `b91a7ae`, and `66e41a9`. No recorded run exercised the canonical branch. Do not treat green `main` CI as evidence that canonical code builds or works.

Branch reconciliation is decision D-A. Do not merge, rebase, delete, or switch release lines without explicit approval.

---

## 4. Source-of-truth hierarchy

When sources conflict, use this order:

1. Actual source code at the verified canonical commit.
2. `project-management/VERIFIED_AUDIT_REPORT.md`, especially §4.1 as the authoritative finding register.
3. `project-management/PROJECT_DISCOVERY_REPORT.md` for repository inventory and U1–U11 evidence.
4. `project-management/REMEDIATION_ROADMAP.md` for dependency order and next work.
5. `PROJECT_MASTER.md` for product vision and scope; its implementation status is stale.
6. `DECISIONS.md` for architecture decisions; D2/D3 status labels are stale.
7. Domain documents: `ARCHITECTURE.md`, `SECURITY.md`, `API_CONTRACTS.md`, `LOCALIZATION.md`, `DATA_RETENTION.md`, `MODERATION_POLICY.md`, `PLATFORM_COMPATIBILITY.md`, `PWA_ARCHITECTURE.md`, `DEPLOYMENT.md`, `TESTING.md`, and `DEVELOPMENT_RULES.md`.
8. `docs/database/STAGE_3_1_1_FINAL_DESIGN.md`; it contains known five/six-table and missing-role drift.
9. `FINAL_COMPREHENSIVE_AUDIT.txt` on `main`; superseded wherever the verified report differs.
10. `CHANGELOG.md` and `TASKS.md`; useful history, partly stale and branch-divergent.
11. `PROJECT_AUDIT_REPORT.md`; do not rely on it as implementation truth because it contradicts canonical code on material points.
12. `AGENTS.md`; environment constraints and standing cautions.

---

## 5. Current implementation status

### 5.1 Implemented by static source assessment only

- Username/password registration and login.
- Rotating refresh tokens with hashed storage, token families, reuse detection, and family revocation.
- Logout by family revocation.
- User service and `GET /api/v1/users/me`.
- Global JWT and role guards.
- CSRF Origin/Referer middleware.
- Global throttling and stricter auth throttling.
- Helmet, cookie parsing, CORS, validation pipe, API prefix, and shutdown hooks.
- Environment validation for critical canonical settings.
- TypeORM entities and one six-table migration.
- PWA manifest, service worker, registration component, and offline page.

### 5.2 Empty API modules

`matching`, `calls`, `reporting`, `moderation`, `admin`, `ai-gateway`, and `i18n` are imported skeleton modules with no product behavior.

### 5.3 Frontend state

The frontend contains only the PWA/layout shell, placeholder page, CSS, service-worker registration, and minimal locale helpers. There is no auth, profile, lobby, matching, call, report, settings, or admin UI, and no implemented backend API client.

### 5.4 Not implemented

Google OAuth, account-deletion lifecycle, refresh-token cleanup jobs, location services, random matching, WebRTC calls, recording, evidence encryption/storage, reporting workflows, moderation and appeals, admin panel, AI gateway behavior, full localization, readiness probes, structured logging, monitoring, distributed throttling, encrypted backup/restore, and retention jobs.

### 5.5 Newly preserved Phase 1B evidence

- `main` CI has no PostgreSQL service and does not set required runtime variables such as `DATABASE_URL` and `JWT_SECRET`.
- The `main` root environment template includes `HOST`, `GOOGLE_REDIRECT_URI`, `AI_MODEL`, `AI_FALLBACK_PROVIDER`, `AI_FALLBACK_MODEL`, `AI_BASE_URL`, `GOOGLE_AI_API_KEY`, and `NEXT_PUBLIC_DEFAULT_LOCALE`, which are absent from the canonical root template.
- Canonical code reads `HOST` and `NEXT_PUBLIC_DEFAULT_LOCALE`, but canonical environment templates do not document them.
- The database design says five tables; the migration defines six, including `purge_audit`.
- The design's user table omits `role`; the migration includes and constrains it.
- No `purge_audit` entity exists.

---

## 6. Known problems and discovery status

### 6.1 Audit register caution

`VERIFIED_AUDIT_REPORT.md` §4.1 remains the authoritative finding register. `PROJECT_CONTEXT.md` previously recorded 63 original findings as 58 CONFIRMED, 3 PARTIALLY CONFIRMED, and 2 CONDITIONAL, with five duplicate relationships tracked separately.

The verified report's executive summary still says 55 CONFIRMED, 3 PARTIALLY CONFIRMED, 2 CONDITIONAL, and 3 duplicates. Phase 1B did not recount every §4.1 row. Discovery gap U2 is therefore PARTLY CLOSED, and no new count should be asserted as reconciled until the row-by-row check is completed.

Highest-priority existing findings remain:

| ID | Problem |
| --- | --- |
| NEW-01 | `main` lacks audited security code; all green CI ran on `main` |
| CI-03 | No CI run has exercised the canonical baseline |
| SEC-05 | Role is read from JWT rather than rechecked against revocation/status model |
| ARCH-01 | Evidence encryption design is internally inconsistent |
| SEC-01 | Referer validation uses unsafe prefix matching |
| SEC-07 | Registration race can surface as an internal error |
| SEC-03 | Stored scrypt parameters can drive unbounded memory allocation |
| TEST-01 | Refresh rotation lacks dedicated test coverage |
| FEAT-03 | i18n is only minimal helper code |
| FEAT-01 | Current Permissions-Policy blocks geolocation |
| DOC-03 | Earlier audit document materially contradicts canonical code |
| NEW-02 | Original audit exists only on `main` |

Existing corrections remain in force: SEC-05 raised to HIGH; SEC-02 description corrected and severity lowered; SEC-06 lowered; duplicate relationships recorded separately; CI-03 corrected to four runs; DOC-03 raised; NEW-06 lowered after verifying the database role constraint.

### 6.2 Phase 1B U1–U11

| ID | Status | Preserved result |
| --- | --- | --- |
| U1 | **OPEN** | No runtime build/test/migration validation; static inspection only |
| U2 | **PARTLY CLOSED** | Executive-summary mismatch identified; §4.1 rows not fully reconciled |
| U3 | **PARTLY CLOSED** | Manifest read; actual ZIP entry listing not verified |
| U4 | **CLOSED** | Temporary package files listed; inspected secret values are literal redaction placeholders |
| U5 | **OPEN** | Full rulesets not readable/verified |
| U6 | **OPEN** | Original Phase 1B source inspection was incomplete; later read found checks, but full behavior and tests remain unverified |
| U7 | **CLOSED** | No ESLint config exists; lint scripts cannot run as configured |
| U8 | **OPEN** | Full root design-document review not completed |
| U9 | **PARTLY CLOSED** | Main CI/env reviewed; branch changelogs not fully reconciled |
| U10 | **CLOSED** | 18 ahead, 3 behind, +3,540 / -633 at starting snapshot |
| U11 | **CLOSED** | Four green runs on `main`; none on canonical branch |

Full evidence and closure steps are in `PROJECT_DISCOVERY_REPORT.md` §11.

---

## 7. Requirements that must not be lost

### 7.1 Language product requirements

- Automatic detection through device/browser language preferences.
- English fallback for unsupported locales and missing keys.
- Manual selection that overrides detection, persists, and can return to automatic.
- Extensible locale registry and catalog structure.
- Persian (`fa`, RTL) and Kyrgyz (`ky`, LTR) support.
- Resolve the `iw` versus `he` Hebrew inconsistency, accepting the non-canonical form as an alias.

Current implementation does not satisfy these requirements.

### 7.2 Communication requirement

All human-readable communication, reports, progress updates, and new documentation must be in English. Source code, identifiers, filenames, and application localization are exempt. The narrow evidence-quotation exception is in `project-management/README.md` §5.

### 7.3 Verification honesty

Never claim a command, test, migration, archive inspection, source review, or write succeeded unless it actually completed. Static source reading is not runtime proof. Preserve failures and incomplete checks accurately.

### 7.4 Development constraints

Inspect before modifying. Do not delete or overwrite working code without approval. Keep changes small and reversible. Do not remove features to simplify another task. Keep TypeScript strict. Do not hardcode user-facing strings. Never place secrets in source or logs. Follow repository editing rules in `DEVELOPMENT_RULES.md`.

### 7.5 Workspace rules

`project-management/` is the canonical home for audits, discovery, plans, reviews, and handoff state. Documentation updates are pre-authorized; application changes and Git operations require explicit authorization unless the current task grants it.

---

## 8. Decisions already made

| Decision | State |
| --- | --- |
| Web-first single codebase with future native wrappers | Decided |
| Next.js + React + TypeScript frontend | Shipped skeleton; document status stale |
| NestJS modular monolith | Shipped skeleton/auth foundation; document status stale |
| scrypt instead of argon2id | Implemented due Alpine/proot arm64 constraints; ADR still needed |
| `gen_random_uuid()` without extension | Implemented for managed-host compatibility |
| Service worker excludes API and cross-origin content | Implemented privacy choice; PWA design document drifts |
| `project-management/` as permanent non-code workspace | Decided 2026-12-04 |
| `fix/audit-issues` as canonical working branch | Current operating decision; release-line reconciliation still D-A |

---

## 9. Constraints

- Development environment is Alpine/proot on `android_arm64`.
- Local binds default to `127.0.0.1`; deployment needs a documented and validated `HOST` strategy.
- No `package-lock.json` exists; installs are not reproducible.
- Free-tier hosting may create cross-site cookie/CORS constraints.
- Hosted repository writes create commits directly; they require authorization and careful multi-file consistency.
- No runtime command has been executed against the canonical branch.
- Full baseline validation needs a real working tree and PostgreSQL 16.

---

## 10. Unresolved decisions and verification gaps

### 10.1 User decisions from the remediation roadmap

| ID | Decision | Blocks |
| --- | --- | --- |
| D-A | Release line and branch reconciliation; treatment of stray branch and original audit | Phase 1 |
| D-B | Same-site or cross-site frontend/API topology | Phase 1 |
| D-C | Access-token revocation and account-status model | Phase 1 |
| D-E | Root versus per-workspace environment-file strategy | Phase 1 |
| D-D | Evidence encryption and moderator-access protocol | Phases 5–6 |

Secondary decisions: coverage thresholds, Hebrew canonical code/alias, account-deletion grace period, and launch scope for Google OAuth.

### 10.2 Remaining Phase 1B verification work

- U1 runtime build/test/migration baseline.
- U2 row-by-row audit-count reconciliation.
- U3 actual ZIP entry and hash listing.
- U5 repository/organisation rulesets with administrative access.
- U6 dedicated auth status trace and behavioral tests.
- U8 full root design-document consistency review.
- U9 line-by-line changelog reconciliation.

---

## 11. Reference files and reading order

| Purpose | File |
| --- | --- |
| Persistent handoff | `project-management/PROJECT_CONTEXT.md` |
| Repository discovery and U1–U11 | `project-management/PROJECT_DISCOVERY_REPORT.md` |
| Authoritative audit register | `project-management/VERIFIED_AUDIT_REPORT.md` |
| Remediation sequence | `project-management/REMEDIATION_ROADMAP.md` |
| Workspace rules | `project-management/README.md` |
| Product vision | `PROJECT_MASTER.md` |
| Architecture decisions | `DECISIONS.md` |
| Database design | `docs/database/STAGE_3_1_1_FINAL_DESIGN.md` |
| Original audit on `main` | `FINAL_COMPREHENSIVE_AUDIT.txt` |
| Unreliable earlier audit | `PROJECT_AUDIT_REPORT.md` |

Required reading order:

`PROJECT_CONTEXT.md` → `PROJECT_DISCOVERY_REPORT.md` → `VERIFIED_AUDIT_REPORT.md` → `REMEDIATION_ROADMAP.md`

---

## 12. Exact next-step instructions

1. Verify the actual branch and HEAD before starting.
2. Read the four permanent documents in the required order.
3. **Next task: close U1.** In a real clone with PostgreSQL 16, confirm scripts and run:

```bash
npm install
npm run typecheck
npm run build
npm run test:api
npm run migration:run --workspace @chat/api
npm run migration:revert --workspace @chat/api
npm run migration:run --workspace @chat/api
```

4. Record verbatim output, including failures, in a dated `project-management/` report. Do not report lint as successful; U7 confirms the configuration is absent.
5. Reconcile U2 after U1 or in parallel as documentation-only work: count every `VERIFIED_AUDIT_REPORT.md` §4.1 row and duplicate relation.
6. Obtain D-A, D-B, D-C, and D-E before any Phase 1 application implementation.
7. Execute remediation Phase 0, then Phase 1, without reordering dependency gates.
8. Update the audit register, roadmap, context, discovery status, and session log together whenever a finding or gap changes.

Standing prohibition for documentation tasks: do not modify application code, dependencies, migrations, tests, runtime configuration, branches, or deployment state without explicit authorization.

---

## 13. Session log

| Date | Session | Outcome |
| --- | --- | --- |
| 2026-12-04 | Audit verification, pass 1 | Reverified all original audit IDs by static source reading; recorded six new findings. No command executed and no file written in that session. |
| 2026-12-04 | Audit gap closure | Closed three audit verification gaps by direct file reads; corrected SEC-01 evidence, NEW-06 severity/description, and DOC-03 severity. No command executed and no file written in that session. |
| 2026-12-04 | Workspace creation | Wrote the four original `project-management/` documents. A hosted-API deviation produced four single-file commits: `42e3094`, `deac00a`, `9953747`, and `d75f994`. History was not rewritten. |
| 2026-12-04 | Saved-document verification | Re-read all four files, verified each commit changed one project-management file, and identified documentation inconsistencies. No application file changed. |
| 2026-12-04 | Documentation reconciliation | Commit `50cde376507c0e5d8a83401d0516b839eb33efd3` reconciled the four permanent documents, disclosed the earlier multi-commit deviation, established §4.1 as the single audit register, corrected decision gates and branch metadata, and preserved runtime-verification limitations. |
| 2026-12-04 | Phase 1 discovery report | Commit `b77f57ed3336910019b5c8b33171682531907e69` added `PROJECT_DISCOVERY_REPORT.md`. No application file changed. |
| 2026-12-05 | Phase 1B discovery completion | Started on `fix/audit-issues` at `b77f57ed3336910019b5c8b33171682531907e69`. Reverified branch heads, branch comparison, Actions history, `main` CI and environment template, canonical environment drift, temporary-package redactions, database design/migration drift, users entities, and both branch changelogs. Preserved statuses: CLOSED U4/U7/U10/U11; PARTLY CLOSED U2/U3/U9; OPEN U1/U5/U6/U8. Updated `PROJECT_DISCOVERY_REPORT.md`, `README.md`, and this handoff in one focused documentation commit with message `docs: complete Phase 1B discovery verification`. Resulting commit is the commit containing this row; its exact SHA must be read from branch history because a Git commit cannot include its own not-yet-computed SHA. No application file changed and no runtime command, ZIP listing, or ruleset check was claimed. |
