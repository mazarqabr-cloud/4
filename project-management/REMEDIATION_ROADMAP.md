# REMEDIATION_ROADMAP.md

**Location:** `project-management/REMEDIATION_ROADMAP.md`
**Baseline:** `fix/audit-issues` @ `b7b935582c6ef2ce75592d9d8633feaef88ab2b2`
**Source of findings:** `project-management/VERIFIED_AUDIT_REPORT.md` (63 original + 6 new)
**Last updated:** 2026-12-04
**Status:** Plan only. Nothing in this document has been implemented.

---

## Summary

The plan has eight phases, 0 to 7, ordered by dependency. Phase 0 settles four product decisions and makes CI run against the canonical branch, because no later fix can be proven without it. Phases 1 to 3 fix and test the code that already exists (authentication, configuration, database). Phases 4 to 7 build the product that does not exist yet (frontend, i18n, matching, calls, moderation, recording, AI, operations).

Four decisions need the user's approval before Phase 1: branch reconciliation, domain topology, access-token revocation model, and the evidence encryption protocol.

---

## How to read this

Phases are **dependency-ordered**, not priority-ordered. Phase 0 comes first not because it is the most severe but because nothing after it can be *proven* without it. Within a phase, items may run in parallel unless a dependency is stated.

Every phase lists: objectives, verified findings addressed, dependencies, expected files, implementation tasks, tests, acceptance criteria, risks, and decisions needing user approval.

**Severities used here are the corrected ones from `VERIFIED_AUDIT_REPORT.md`, not the originals.**

| Corrected severity | Findings |
| --- | --- |
| Raised | SEC-05 (MEDIUM → HIGH), DOC-03 (MEDIUM → MEDIUM-HIGH) |
| Lowered | SEC-02 (→ LOW-MEDIUM), SEC-06 (→ LOW), NEW-06 (→ LOW-MEDIUM, documentation only) |
| Merged | SEC-09 into SEC-05; DB-01 into SEC-07 |
| Duplicates | DB-03 = SEC-04; DB-04 = AUTH-03; DB-05 = TEST-01 |

---

## Phase 0 — Decisions and verification baseline

**Why first:** four product decisions block the design of Phase 1 code, and no fix can be verified until CI actually runs against the canonical branch. Doing security work before this means writing code you cannot prove works.

### Objectives
Settle the four blocking decisions. Make CI run on the canonical branch, with a lockfile, lint and dependency scanning. Produce the first honest build and test record for `b7b9355`.

### Verified findings addressed
NEW-01 (branch divergence), NEW-02 (audit not on the audited branch — already addressed for the new documents, which live on the canonical branch), CI-01, CI-02, CI-03, CI-04, CI-05, SEC-08 (decision), SEC-05 (decision), ARCH-01 (decision), CFG-01 (decision).

### Dependencies
None. This is the entry point.

### Decisions requiring user approval

| # | Decision | Options | Consequence |
| --- | --- | --- | --- |
| D-A | Branch reconciliation | (1) Make `fix/audit-issues` the release line and retire `main`; (2) merge `fix/audit-issues` into `main` deliberately; (3) keep both with a stated purpose each | Determines where every later commit goes. **Must be a human decision.** Includes deleting the stray `project-management` branch created from `main`. |
| D-B | Domain topology | Same-site (one registrable domain) vs cross-site (separate hosts) | Same-site keeps `SameSite=Lax` and needs no change. Cross-site requires `SameSite=None; Secure`, strict origin allow-listing and an additional CSRF token, because the Origin check then carries the whole load. |
| D-C | Access-token revocation | (1) `token_version` column checked per request; (2) Redis revocation list; (3) database status check on privileged routes only; (4) accept the 15-minute window explicitly | (1) costs one indexed read per request and is simple; (2) adds a Redis hard dependency to auth; (3) is cheapest but leaves non-privileged routes stale; (4) is free but must be written into `SECURITY.md` and accepted in writing. |
| D-D | Evidence encryption protocol | (1) Key escrow at report time; (2) re-encrypt to a moderation public key client-side; (3) review-time key release with user consent | (2) preserves the "server never sees plaintext" claim and is the only option that keeps `SECURITY.md` honest; it is also the most work. (1) is simplest and breaks the privacy claim. |
| D-E | Environment file strategy (CFG-01) | Per-workspace env files only, or one root file loaded explicitly by both workspaces | Lower urgency, but it changes the README and both templates, so decide it before Phase 1 touches the env contract. |

### Implementation tasks
1. Generate and commit `package-lock.json`; switch CI from `npm install` to `npm ci`; enable `cache: npm` in `actions/setup-node`.
2. Add `fix/audit-issues` (or the agreed release branch) to the CI `push` trigger; or require PRs with checks and create the first PR.
3. Add an ESLint flat config at the root covering both workspaces; add `eslint` and the TypeScript plugin as devDependencies to `apps/web` (which currently declares a lint script with no linter installed); add a `Lint` step to CI.
4. Add a `Dependency audit` step (`npm audit --audit-level=high`) and a `.github/dependabot.yml` for npm and GitHub Actions.
5. Add a `Migrations up/revert/up` step to CI against the PostgreSQL 16 service container. Confirm first whether the existing workflow already provisions that service.
6. Trigger CI on the canonical commit and record the result.
7. Record D-A to D-E in `DECISIONS.md` with status "Decided" and a date, and fix the stale D2 and D3 statuses in the same edit (DOC-05).

### Expected files
`package-lock.json`, `.github/workflows/ci.yml`, `eslint.config.mjs`, `.github/dependabot.yml`, `apps/web/package.json`, `apps/api/package.json`, `DECISIONS.md`.

### Tests
No new application tests. The deliverable is a CI run whose logs are the evidence.

### Acceptance criteria
- A CI run exists whose head SHA is the canonical commit, or its direct descendant containing only the Phase 0 tooling changes.
- That run executes, and passes: install from lockfile, lint (both workspaces), typecheck (both), build (both), unit tests, migrations up → revert → up.
- Lint produces zero errors, or a documented baseline of accepted warnings.
- A dependency audit step runs and its high/critical findings are triaged in writing.
- Decisions D-A to D-E are recorded in `DECISIONS.md`.

### Risks
- Generating the lockfile may be impossible in the Alpine/proot environment, which is why it does not exist. Mitigation: generate it in CI or on another machine and commit the artefact.
- Adding lint to a codebase that has never been linted will surface a wave of errors. Mitigate by setting a baseline rather than blocking the pipeline on day one.
- The first honest CI run on the canonical branch **may fail**. That is the point. Do not fix it by weakening the pipeline.

---

## Phase 1 — Security correctness

**Why second:** these are real defects in code that already runs. They are cheap to fix and each one is independently testable once Phase 0 exists.

### Objectives
Close every confirmed security defect in the authentication and configuration layer, and make the error contract uniform so failures stop leaking as 500s.

### Verified findings addressed
SEC-01 (MEDIUM), SEC-03 (MEDIUM), SEC-05 + SEC-09 (HIGH, merged), SEC-07 + DB-01 (MEDIUM, merged), SEC-02 (LOW-MEDIUM), SEC-06 (LOW), API-02 (MEDIUM), CFG-01 (MEDIUM, per D-E), CFG-02 (MEDIUM), CFG-03 (LOW-MEDIUM), CFG-04 (MEDIUM), SEC-08 (conditional, per D-B), DOC-04.

### Dependencies
Phase 0 complete. D-B, D-C and D-E decided.

### Implementation tasks

**1. SEC-01 — Referer origin parsing.** In `csrf-origin.middleware.ts`, replace `this.allowed.some((a) => referer.startsWith(a))` with `new URL(referer).origin` compared exactly against the allow-list. Reject malformed URLs. Keep the existing exact-match Origin branch unchanged; it is already correct.

**2. SEC-03 — scrypt bounds.** In `password.service.ts`, add hard constants `MAX_N`, `MAX_R`, `MAX_P` and validate the parsed values before calling scrypt. Compute `maxmem` from those constants, never from stored values. Require `keylen === 32` and a 16-byte salt. Use strict Base64 decoding. Fail closed on any malformed record. Delete the "FIPS-adjacent" wording from the file comment.

**3. SEC-05 + SEC-09 — revocation.** Implement whichever model D-C selected. If `token_version`: add the column by migration (coordinate with Phase 2), include it in the JWT payload, and compare it in `JwtAuthGuard`. Bump it on logout, role change, suspension and ban.

**4. SEC-07 + DB-01 — transactional registration.** Move the existence check inside the transaction, or drop it and rely on the unique index `uq_user_username_norm`. Wrap user, credential and initial token family in one transaction. Catch PostgreSQL `23505` and throw `ConflictException`. Never surface the raw driver error.

**5. SEC-02 — lock ordering.** Make `logout()` acquire locks in the documented User → Family → Token order, or record a deliberate exception in the design document with the reasoning.

**6. SEC-06 — timing.** Compute a dummy scrypt hash against a fixed throwaway record when the username is not found.

**7. API-02 — exception filter.** Add a global `@Catch()` filter emitting `{ error: { code, message, details } }` per `API_CONTRACTS.md` §4. Normalise validation errors, auth errors, authorisation errors and database conflicts. Never expose stack traces or database internals.

**8. CFG-02, CFG-03, CFG-04 — environment contract.** Require non-empty, well-formed `CORS_ORIGINS` when `NODE_ENV=production`. Add `HOST` with validation. Validate `PORT` 1–65535, `DATABASE_URL` as a PostgreSQL URL, `JWT_EXPIRES_IN` against a duration pattern, `REFRESH_TOKEN_TTL_DAYS` as a bounded positive integer. Remove the silent 30-day fallback in `AuthService.refreshTtlMs()`; fail at startup instead.

**9. CFG-01 — env file strategy** per D-E. Update `README.md` and both `.env.example` files in the same change.

**10. SEC-08 — cookie attributes** per D-B.

**11. DOC-04 — hashing policy.** Update `SECURITY.md` §1 to say scrypt, and add an ADR to `DECISIONS.md` recording why argon2id was rejected.

### Expected files
`apps/api/src/common/middleware/csrf-origin.middleware.ts`, `apps/api/src/common/password.service.ts`, `apps/api/src/common/guards/jwt-auth.guard.ts`, `apps/api/src/common/filters/http-exception.filter.ts` (new), `apps/api/src/config/env.validation.ts`, `apps/api/src/modules/users/users.service.ts`, `apps/api/src/modules/auth/auth.service.ts`, `apps/api/src/modules/auth/auth.controller.ts`, `apps/api/src/main.ts`, `apps/api/src/database/data-source.ts`, both `.env.example` files, `README.md`, `SECURITY.md`, `DECISIONS.md`.

### Tests
- CSRF: exact allowed origin passes; `https://allowed.example.evil.test` fails; unapproved subdomain fails; malformed URL fails; both headers absent fails; safe methods bypass.
- scrypt: malformed records rejected; oversized N rejected; wrong keylen rejected; wrong salt length rejected; valid round trip unaffected.
- Revocation: a token issued before demotion cannot reach an admin route; a suspended user is rejected within the agreed window.
- Registration: two concurrent identical registrations produce exactly one user and one 409.
- Error envelope: validation, auth, authorisation, conflict and internal errors all match the documented shape; no stack trace leaks.
- Environment: production without `CORS_ORIGINS` fails to boot; out-of-range `PORT` fails; invalid `REFRESH_TOKEN_TTL_DAYS` fails rather than defaulting.

### Acceptance criteria
Every test above passes in CI against the canonical branch. No raw database error can reach a client. The application refuses to start on invalid critical configuration rather than substituting a default.

### Risks
- The revocation change (SEC-05) touches the hot path of every authenticated request. Measure the added latency before merging.
- Tightening environment validation will break existing local setups. Ship the `.env.example` updates in the same change and note it in `CHANGELOG.md`.
- Existing stored password hashes must still verify after the scrypt bounds are added. The bounds must sit at or above the current production parameters (N=65536, r=8, p=1).

### Decisions requiring user approval
None beyond D-B, D-C and D-E from Phase 0.

---

## Phase 2 — Database integrity and account lifecycle

### Objectives
Make the database enforce the invariants the application currently enforces alone, and implement the account lifecycle the schema already anticipates.

### Verified findings addressed
SEC-04 + DB-03 (MEDIUM), AUTH-03 + DB-04 (MEDIUM), AUTH-04 (MEDIUM), OPS-03 (MEDIUM, token and account scope), DB-02 (LOW-MEDIUM), NEW-06 (LOW-MEDIUM, documentation only), NEW-05 (design-document part).

### Dependencies
Phase 1 complete (the registration transaction change touches the same service). If D-C chose `token_version`, that column ships in this phase's migration.

### Implementation tasks
1. New migration adding the composite FK on `(replaced_by_token_id, family_id, user_id)` referencing `refresh_token (id, family_id, user_id)`, backed by the existing `uq_refresh_token_id_family_user`. Note that `ON DELETE SET NULL` on a composite FK would null `family_id` and `user_id` as well, which are `NOT NULL`; use the column-list form `ON DELETE SET NULL (replaced_by_token_id)` available from PostgreSQL 15, or choose a different delete action. Verify this against PostgreSQL 16 before writing the migration.
2. Update `docs/database/STAGE_3_1_1_FINAL_DESIGN.md` to include the `role` column and its existing `ck_user_role` constraint (NEW-06), translate the document to English with the SQL kept verbatim, and fix the corrupted title (NEW-05). **No migration is needed for `role`; the constraint already exists.**
3. Implement the deletion lifecycle in `users.service.ts`: request deletion (sets `pending_deletion_at`, status `pending_deletion`, revokes all token families), cancel pending deletion within the policy window, scheduled final purge, hard delete writing to `purge_audit`.
4. Implement scheduled cleanup for expired refresh tokens, revoked tokens past the reuse-detection window, and families with no valid tokens. Add `@nestjs/schedule`. Make retention windows configurable. The indexes `ix_refresh_token_expires` and `ix_refresh_token_revoked` already exist.
5. Resolve DB-02: test TypeORM's migration locking with two concurrent runners and either accept it or add the advisory lock the design document specifies.

### Expected files
`apps/api/src/database/migrations/<timestamp>-TokenOwnershipAndLifecycle.ts` (new), `apps/api/src/modules/users/users.service.ts`, `apps/api/src/modules/users/users.controller.ts`, `apps/api/src/modules/auth/auth.service.ts`, `apps/api/src/common/tasks/retention.task.ts` (new), `apps/api/package.json`, `docs/database/STAGE_3_1_1_FINAL_DESIGN.md`, `DATA_RETENTION.md`.

### Tests
- Cross-user and cross-family replacement references are rejected by the database, not just the service.
- Regression: invalid `role` and `status` values remain rejected by the existing CHECK constraints.
- Deleting a replacement token does not violate `NOT NULL` on `family_id` or `user_id`.
- Deletion request revokes every active session immediately.
- Cancellation restores the account within the policy window and fails outside it.
- Purge writes a `purge_audit` row that survives the user row.
- Cleanup never deletes an active token and never deletes a revoked token still inside the reuse-detection window.
- Migration up → revert → up succeeds on a clean PostgreSQL 16.

### Acceptance criteria
The composite FK exists and is enforced. The full deletion lifecycle works end to end with audit records. Retention jobs are configurable, tested and safe under concurrent authentication. The design document describes the schema that actually ships.

### Risks
- The composite FK requires the referenced unique constraint to exist and match exactly. It does exist; confirm the column order matches.
- The delete action on the composite FK is the subtle part (task 1). Getting it wrong either blocks token cleanup or fails at runtime.
- Retention jobs that delete too eagerly destroy the reuse-detection window and silently weaken the rotation protections. Make the window explicit and test the boundary.

### Decisions requiring user approval
Retention windows: how long after `pending_deletion_at` does the final purge run, and how long may a user cancel? `DATA_RETENTION.md` does not currently state a number. Also: how long are revoked refresh tokens kept for reuse detection?

---

## Phase 3 — Test coverage and security regression suite

### Objectives
Make the auth layer actually tested, and build the regression suite that stops Phases 1 and 2 from silently regressing.

### Verified findings addressed
TEST-01 + DB-05 (HIGH), TEST-02 (MEDIUM), TEST-03 (MEDIUM), TEST-04 (HIGH), TEST-05 (LOW-MEDIUM).

### Dependencies
Phases 1 and 2, since the tests assert the fixed behaviour. In practice each Phase 1 and Phase 2 change should land with its own tests; this phase closes whatever is left and consolidates the suite.

### Implementation tasks
1. Integration tests for the full auth lifecycle against a real PostgreSQL: register, login, rotate, reuse detection, family revocation, logout, expired token, suspended user, deleted user, concurrent rotation, transaction rollback.
2. A dedicated security regression suite covering every Phase 1 test listed above, kept as a separate, clearly named suite so it cannot be quietly skipped.
3. Remove `"passWithNoTests": true` from `apps/api/test/jest-e2e.json` and add at least one real end-to-end test.
4. Add a frontend test framework (Vitest plus React Testing Library) and Playwright for critical flows. Initially this covers the i18n helpers; it expands in Phase 4.
5. Add `coverageThreshold` to `apps/api/jest.config.js` once real coverage exists. Set it from the measured baseline, not an aspirational number.

### Expected files
`apps/api/src/modules/auth/auth.service.integration.spec.ts` (new), `apps/api/src/common/security.regression.spec.ts` (new), `apps/api/test/auth.e2e-spec.ts` (new), `apps/api/test/jest-e2e.json`, `apps/api/jest.config.js`, `apps/web/vitest.config.ts` (new), `apps/web/package.json`, `playwright.config.ts` (new), `.github/workflows/ci.yml`.

### Tests
This phase *is* the tests.

### Acceptance criteria
`rotate()` has meaningful coverage including reuse detection and concurrency. A passing E2E job proves real tests executed, not an empty suite. The frontend has a runnable test command. Coverage thresholds are enforced and derived from the actual baseline.

### Risks
Integration tests need a real database in CI. Concurrency tests are flaky by nature; use deterministic barriers, not sleeps. Playwright browsers may not install in the Alpine/proot development environment; run them in CI only if so.

### Decisions requiring user approval
Coverage threshold values, once a measured baseline exists.

---

## Phase 4 — Frontend foundation, i18n and geolocation

### Objectives
Deliver the language requirements in full, and build the authentication UI so the product is usable without curl.

### Verified findings addressed
FEAT-03 (HIGH), FEAT-02 (HIGH), FEAT-01 (HIGH), FEAT-04 (HIGH), API-03 (MEDIUM), AUTH-02 (MEDIUM), NEW-03 (MEDIUM), PWA-02 (LOW), PWA-03 (LOW). AUTH-01 (Google OAuth) lands here if it is in launch scope.

### Dependencies
Phase 1 (the error envelope, since the UI consumes it) and Phase 3 (a frontend test harness must exist).

### Implementation tasks
1. **Locale registry**: a single shared supported-locale list consumed by both workspaces. Resolve NEW-03 by choosing `he` as canonical and accepting `iw` as an input alias.
2. **Detection**: read `navigator.languages`, match against the registry with region-variant fallback (`en-GB` → `en`), fall back to `en`.
3. **Manual selection**: a switcher that persists the choice, takes priority over detection, and offers a return to automatic.
4. **Catalogs**: message catalogs with per-key English fallback. Ship `en`, `fa` (RTL) and `ky` (LTR) first, since those are the named requirements.
5. **Direction**: derive `dir` from the resolved locale rather than the static `DEFAULT_LOCALE` currently used in `layout.tsx`.
6. **API-03**: validate `preferredLanguage` against the same registry; fall back to `en` or return a controlled validation error. Do not add a database CHECK constraint for locales, because that would make every new language a migration and break the extensibility requirement.
7. **FEAT-01**: change `Permissions-Policy` to `geolocation=(self)` **at the same time** as implementing location handling, not before.
8. **FEAT-04**: country/region/city data, cascading selection, manual override, permission requested only at the moment of opt-in, no continuous tracking.
9. **FEAT-02 / AUTH-02**: registration, login, profile and settings UI against the implemented endpoints; profile update and username change endpoints to support it.
10. **PWA-02 / PWA-03**: a cached application shell once real UI exists, plus update detection with a user-facing reload prompt.
11. **AUTH-01** (if in scope): authorisation redirect, callback, state and nonce handling, ID-token verification, account linking against the existing `oauth_account` table.

### Expected files
`apps/web/src/lib/locales.ts` (new), `apps/web/src/lib/i18n.ts`, `apps/web/src/locales/{en,fa,ky}.json` (new), `apps/web/src/components/LanguageSwitcher.tsx` (new), `apps/web/src/app/layout.tsx`, `apps/web/src/app/(auth)/**` (new), `apps/web/next.config.ts`, `apps/web/public/sw.js`, `apps/web/src/app/sw-register.tsx`, `apps/api/src/modules/i18n/**`, `apps/api/src/modules/auth/dto/register.dto.ts`, `apps/api/src/modules/users/users.controller.ts`, `LOCALIZATION.md`.

### Tests
Detection picks the device language when supported; falls back to `en` when not; manual selection overrides detection and survives a reload; returning to automatic works; a missing key falls back to English rather than rendering the key; `fa` renders RTL and `ky` renders LTR; `iw` input resolves to `he`; adding a locale requires only a catalog plus a registry entry; `preferredLanguage` validation accepts supported and rejects or coerces unsupported values; geolocation permission is requested only on opt-in.

### Acceptance criteria
All six language requirements in `PROJECT_CONTEXT.md` §7.1 are demonstrably met, with `fa` and `ky` both working. The complete registration and login journey works through the UI.

### Risks
Changing the Permissions-Policy before location handling exists opens a capability with no consumer. Keep the two changes in one commit. Translation quality for `fa` and `ky` needs a native reviewer; machine translation alone is not acceptable for a launch catalog.

### Decisions requiring user approval
Whether Google OAuth is in launch scope (AUTH-01). Who reviews the `fa` and `ky` catalogs. Which i18n library to adopt, if any, versus a small in-house loader.

---

## Phase 5 — Matching, calls and moderation

### Objectives
Build the core product loop: find a partner, connect, report, moderate.

### Verified findings addressed
FEAT-05 (HIGH), FEAT-06 (HIGH), FEAT-07 (HIGH), FEAT-08 (HIGH), FEAT-09 (HIGH), SCALE-01 (MEDIUM), SCALE-02 (conditional), API-01 (MEDIUM), API-04 (LOW).

### Dependencies
Phase 4 (there must be a UI), Phase 1 (admin routes depend on working revocation, since FEAT-09 is what makes SEC-05 dangerous). FEAT-07 evidence upload depends on D-D from Phase 0.

### Implementation tasks
1. Redis provider wired into the application; `ioredis` is already a dependency but no client exists anywhere.
2. Matching: queue management, country/region/city filters, atomic user claiming, duplicate-match prevention, stale-entry cleanup, cancellation, presence and heartbeat.
3. LiveKit: server-side room creation, short-lived tokens scoped to room and identity, authenticated signalling.
4. Reporting: report entity, evidence upload per the D-D protocol, duplicate handling, access control, protection of evidence from rolling deletion.
5. Moderation: AI assessment as an assistant only, human review and confirmation for serious punishments, confidence handling, appeals, full audit trail.
6. Admin: user management, report review, evidence inspection, suspension and banning, feature flags, admin audit log, all behind strict RBAC.
7. SCALE-01: Redis-backed throttler storage with a defined failure mode. For authentication endpoints, fail closed.
8. SCALE-02: configure trust-proxy for known infrastructure only, per the topology chosen in D-B.
9. API-01: add an implementation-status column to every endpoint in `API_CONTRACTS.md`; fix the `auth/me` versus `users/me` discrepancy.
10. API-04: split liveness from readiness now that PostgreSQL and Redis are load-bearing.

### Expected files
`apps/api/src/modules/matching/**`, `apps/api/src/modules/calls/**`, `apps/api/src/modules/reporting/**`, `apps/api/src/modules/moderation/**`, `apps/api/src/modules/admin/**`, `apps/api/src/common/redis/**` (new), `apps/api/src/modules/health/**`, `apps/api/src/app.module.ts`, `apps/api/src/main.ts`, new migrations, `apps/web/src/app/**` for lobby, call, report and admin screens, `API_CONTRACTS.md`.

### Tests
A user cannot match with themselves; cannot be matched twice simultaneously; stale queue entries are removed; cancellation is reliable; filters apply to the next match; no unauthorised room join; tokens are scoped and short-lived; duplicate reports are handled; evidence is protected from deletion while a report is active; AI cannot apply a serious punishment without human confirmation; a normal user cannot reach any admin endpoint; every admin action produces an audit record.

### Acceptance criteria
The full journey works end to end: register → set language → set location → match → call → report → moderate → admin action, with every admin action audited.

### Risks
This is the largest phase by far and should be split into sub-phases at planning time (5a matching, 5b calls, 5c reporting, 5d moderation and admin). Matching concurrency bugs are the hardest class to find after launch; invest in the atomic-claiming tests. Admin endpoints are the reason SEC-05 was raised to HIGH, so do not ship them before revocation works.

### Decisions requiring user approval
LiveKit Cloud versus self-hosted. The penalty ladder thresholds in `MODERATION_POLICY.md`. Which punishments count as "serious" and require human confirmation. Rate-limiter failure mode when Redis is down.

---

## Phase 6 — Recording, evidence encryption, backup and retention

### Objectives
Deliver the privacy-critical capabilities, which are the hardest in the product and entirely design-only today.

### Verified findings addressed
ARCH-01 (HIGH design risk), ARCH-02 (HIGH product risk), ARCH-03 (HIGH product risk), OPS-03 (remaining retention scope: evidence, reports, audit records).

### Dependencies
D-D decided in Phase 0. Phase 5 complete (recording needs calls; evidence needs reporting).

### Implementation tasks
1. Write the evidence encryption protocol chosen in D-D into `SECURITY.md` as a single, internally consistent specification before writing any code. If the chosen protocol means the server does see plaintext at some point, say so plainly rather than keeping a false claim.
2. Platform capability adapter: detect MediaRecorder support, OPFS versus IndexedDB, background behaviour. Never claim iOS background recording works; `AGENTS.md` is explicit about this.
3. Local encrypted recording: AES-GCM, local and remote stream composition, audio synchronisation, interruption recovery, quota exhaustion handling.
4. Rolling archive per `DATA_RETENTION.md`: configurable limit defaulting to 10, oldest-eligible deletion on completion, incomplete and evidence-linked recordings never eligible.
5. Encrypted backup and restore with fixed, documented KDF parameters. The iteration counts and salt handling are what make or break this; pin them in the document.
6. Remaining retention: evidence expiration, report retention, administrative audit retention.

### Expected files
`apps/web/src/lib/recording/**` (new), `apps/web/src/lib/crypto/**` (new), `apps/web/src/lib/platform/**` (new), `apps/api/src/modules/reporting/evidence/**`, `apps/api/src/common/tasks/retention.task.ts`, `SECURITY.md`, `DATA_RETENTION.md`, `PLATFORM_COMPATIBILITY.md`.

### Tests
Encryption round trip; key wrapping and unwrapping; interruption mid-recording recovers; `QuotaExceededError` triggers oldest-first cleanup of non-evidence recordings only and never crashes; rolling archive honours the configurable limit; evidence linked to an active report is never deleted; backup restores on a second device with the correct passphrase and fails cleanly with a wrong one; the real-device browser matrix passes before any platform is declared supported.

### Acceptance criteria
`SECURITY.md` contains one coherent evidence protocol with no contradictions. No platform is marked supported until its real-device capability tests pass.

### Risks
This is where the project is most likely to discover that a stated requirement is not achievable on a target platform, specifically iOS background recording. That outcome must be reported honestly and routed to the Capacitor wrapper path, not papered over. Recording both parties also carries consent and legal obligations that vary by jurisdiction; this needs a legal review the audit cannot provide.

### Decisions requiring user approval
KDF choice and parameters. Whether recording is on by default or opt-in, and how consent is collected from both parties. Evidence retention periods. Whether iOS ships without background recording or waits for the Capacitor wrapper.

---

## Phase 7 — AI gateway, monitoring and production readiness

### Objectives
Make the system observable and operable, and add AI as an optional assist that core flows never depend on.

### Verified findings addressed
FEAT-10 (HIGH), OPS-01 (MEDIUM), OPS-02 (MEDIUM), CI-05 (ongoing), DOC-01, DOC-02, DOC-03, DOC-06, PWA-01, NEW-04, NEW-05 (remaining part). DOC-04 and DOC-05 are closed earlier in Phases 1 and 0 respectively.

### Dependencies
Phase 5 (moderation is the AI consumer), Phase 6 (retention and evidence need monitoring).

### Implementation tasks
1. AI gateway: provider adapters, model routing, fallback, timeouts, retries, usage limits, cost tracking, normalised provider errors. Authentication, matching and calls must keep working with the AI gateway disabled.
2. Monitoring: structured logging, request correlation IDs, error tracking, database, Redis, LiveKit, storage and AI-cost monitoring, alerts for service failure and abuse patterns.
3. Readiness probes and defined graceful-degradation behaviour per dependency.
4. Documentation reconciliation, all of it in one deliberate pass:
   - `PROJECT_MASTER.md` status line (DOC-01).
   - `TASKS.md` versus `CHANGELOG.md` duplication; point both at `project-management/REMEDIATION_ROADMAP.md` as the live plan (DOC-02).
   - `PROJECT_AUDIT_REPORT.md`: add a dated "superseded, do not rely" header pointing to `project-management/VERIFIED_AUDIT_REPORT.md`; do not delete it (DOC-03, NEW-05).
   - `PWA_ARCHITECTURE.md` caching claims corrected to match `sw.js` (PWA-01, DOC-06).
   - Untrack `STAGE_3_1_1_REVIEW_PACKAGE.zip` and correct the CHANGELOG claim (NEW-04). This is a Git operation and needs explicit authorization.
5. Real-device platform validation, security testing, deployment testing, final release-readiness audit saved into `project-management/`.

### Expected files
`apps/api/src/modules/ai-gateway/**`, `apps/api/src/common/logging/**` (new), `apps/api/src/modules/health/**`, `PROJECT_MASTER.md`, `TASKS.md`, `CHANGELOG.md`, `PROJECT_AUDIT_REPORT.md`, `PWA_ARCHITECTURE.md`, `DEPLOYMENT.md`, and a dated release-readiness report in `project-management/`.

### Tests
Providers can be swapped without rewriting moderation logic; timeouts and provider failures are handled without breaking core flows; usage and cost are tracked; budget limits are enforced; readiness correctly reports dependency failure; logs carry a correlation ID end to end and contain no secrets or tokens.

### Acceptance criteria
Core authentication, matching and calls function with AI fully disabled. Every operational failure mode produces an alert. No document contradicts the implementation.

### Risks
Documentation cleanup is always deferred and never done. Schedule it as a blocking release gate, not a nice-to-have. Per `DEVELOPMENT_RULES.md`, do not delete documents; correct them and archive superseded versions.

### Decisions requiring user approval
AI provider(s) and monthly cost ceiling. Monitoring and error-tracking vendor. Hosting providers for production, which must agree with D-B.

---

## Cross-phase rules

- **Never claim a command or test succeeded unless it was actually executed.** Record real output, including failures.
- Every closed finding is updated in `project-management/VERIFIED_AUDIT_REPORT.md`, this roadmap and `project-management/PROJECT_CONTEXT.md` §6 **in the same change** that closes it, with the evidence.
- No application change is merged without a CI run against the branch it targets.
- Documents are corrected, never deleted. Superseded content is archived with a dated note.
- New user-facing text goes through i18n keys from the first line written, per `DEVELOPMENT_RULES.md` §2.
- Documentation work inside `project-management/` is pre-authorized. Application changes, dependency changes, database changes, deployment and every Git operation still require explicit authorization, per `project-management/README.md` §3.

---

## Finding-to-phase coverage check

| Phase | Findings |
| --- | --- |
| 0 | NEW-01, NEW-02, CI-01, CI-02, CI-03, CI-04, CI-05, DOC-05, plus decisions for SEC-05, SEC-08, ARCH-01, CFG-01 |
| 1 | SEC-01, SEC-02, SEC-03, SEC-05, SEC-06, SEC-07, SEC-08, SEC-09, DB-01, API-02, CFG-01, CFG-02, CFG-03, CFG-04, DOC-04 |
| 2 | SEC-04, DB-02, DB-03, DB-04, AUTH-03, AUTH-04, OPS-03 (token and account scope), NEW-06, NEW-05 (design document) |
| 3 | TEST-01, TEST-02, TEST-03, TEST-04, TEST-05, DB-05 |
| 4 | FEAT-01, FEAT-02, FEAT-03, FEAT-04, API-03, AUTH-01 (if in scope), AUTH-02, PWA-02, PWA-03, NEW-03 |
| 5 | FEAT-05, FEAT-06, FEAT-07, FEAT-08, FEAT-09, SCALE-01, SCALE-02, API-01, API-04 |
| 6 | ARCH-01, ARCH-02, ARCH-03, OPS-03 (evidence, report and audit scope) |
| 7 | FEAT-10, OPS-01, OPS-02, DOC-01, DOC-02, DOC-03, DOC-06, PWA-01, NEW-04, NEW-05 (remaining) |

All 63 original findings plus NEW-01 to NEW-06 are assigned. Count by family: SEC 9, CFG 4, FEAT 10, AUTH 4, API 4, DB 5, SCALE 2, TEST 5, CI 5, PWA 3, DOC 6, ARCH 3, OPS 3 = 63.

AUTH-01 is the one item whose phase depends on a scope decision: Phase 4 if Google OAuth is in launch scope, otherwise deferred past launch and recorded as such in `DECISIONS.md`.

---

## Next steps

1. Put decisions D-A to D-E in front of the user and record the answers in `DECISIONS.md`.
2. Run the real verification suite on the canonical baseline with a shell and PostgreSQL 16, and record the output verbatim in a dated file in `project-management/`.
3. Start Phase 0 tooling tasks 1 to 6 once D-A is settled and implementation is explicitly authorized.
4. After each phase, update the coverage table above, `VERIFIED_AUDIT_REPORT.md` and `PROJECT_CONTEXT.md` §6, §10 and §12.
